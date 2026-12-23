create table public.journal(
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 day date not null,
 kind text not null check(kind in ('profile','opening','received','expense','transfer','refund','reserve','goal','allocate','withdraw','deploy','move','void','budget','expected','payment','category')),
 amount numeric(15,0) not null check(amount between 0 and 999999999999999),
 account text not null default '',
 destination text not null default '',
 fund text not null default '',
 related uuid,
 replaces uuid,
 details jsonb not null default '{}' check(jsonb_typeof(details)='object'),
 acknowledged boolean not null default false,
 primary key(owner,id), unique(owner,replaces),
 foreign key(owner,replaces) references public.journal(owner,id),
 foreign key(owner,related) references public.journal(owner,id)
);
alter table public.journal enable row level security;
revoke all on public.journal from anon,authenticated;
grant select on public.journal to authenticated;
grant insert(id,day,kind,amount,account,destination,fund,related,replaces,details,acknowledged) on public.journal to authenticated;
create policy own_read on public.journal for select to authenticated using(owner=auth.uid());
create policy own_post on public.journal for insert to authenticated with check(owner=auth.uid());
create unique index one_profile on public.journal(owner) where kind='profile';
create unique index one_account on public.journal(owner,lower(account)) where kind='opening';
create unique index one_fund on public.journal(owner,lower(fund)) where kind in ('reserve','goal');
create view public.effective with(security_invoker=true) as
select j.* from public.journal j where kind!='void' and not exists(select from public.journal r where r.owner=j.owner and r.replaces=j.id);
grant select on public.effective to authenticated;

create function public.validate_entry() returns trigger language plpgsql security invoker set search_path='' as $$
declare prev public.journal; zone text;
begin
 if new.owner is distinct from auth.uid() or auth.uid() is null then raise exception 'Invalid owner'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.owner::text,0));
 select details->>'zone' into zone from public.journal where owner=new.owner and kind='profile';
 if new.kind='profile' then zone:=new.details->>'zone'; end if;
 if zone is null then raise exception 'Create profile first'; end if;
 if new.kind not in ('payment','expected','budget','goal','reserve') and new.day>(now() at time zone zone)::date then raise exception 'Future posting'; end if;
 if new.kind not in ('opening','profile','reserve','category','void') and new.amount<=0 then raise exception 'Enter a positive amount'; end if;
 if exists(select from jsonb_each(new.details) f where jsonb_typeof(f.value)<>'string') then raise exception 'Expected text details'; end if;
 if new.details ? 'rate' and new.details->>'rate' !~ '^([0-9]{1,2}|100)$' then raise exception 'Check allocation rate'; end if;
 if new.details ? 'warning' and new.details->>'warning' !~ '^([0-9]{1,2}|100)$' then raise exception 'Check budget warning'; end if;
 if new.kind='opening' and trim(new.account)='' then raise exception 'Name account'; end if;
 if new.kind in ('reserve','goal') and trim(new.fund)='' then raise exception 'Name fund'; end if;
 if new.kind in ('expense','received','transfer','deploy','refund') and not exists(select from public.journal where owner=new.owner and kind='opening' and account=new.account and day<=new.day) then raise exception 'Check account and opening date'; end if;
 if new.kind='transfer' and (new.account=new.destination or not exists(select from public.journal where owner=new.owner and kind='opening' and account=new.destination and day<=new.day)) then raise exception 'Choose another valid account'; end if;
 if new.kind='move' and (new.fund=new.details->>'target' or not exists(select from public.journal where owner=new.owner and kind in ('reserve','goal') and fund=new.details->>'target')) then raise exception 'Choose a different valid fund'; end if;
 if new.kind in ('allocate','withdraw','deploy','move') and not exists(select from public.journal where owner=new.owner and kind in ('reserve','goal') and fund=new.fund and (new.kind!='deploy' or kind='reserve')) then raise exception 'Invalid fund'; end if;
 if new.replaces is not null then
 select * into prev from public.effective where owner=new.owner and id=new.replaces;
 if prev.id is null or prev.kind in ('profile','opening','reserve','goal') or new.kind not in ('void',prev.kind) then raise exception 'Invalid correction'; end if;
 elsif new.kind='void' then raise exception 'Choose entry'; end if;
 if new.kind='refund' and not exists(select from public.effective where owner=new.owner and id=new.related and kind='expense' and day<=new.day and account=new.account) then raise exception 'Link original expense and account'; end if;
 return new;
end $$;
create trigger validate before insert on public.journal for each row execute function public.validate_entry();

create function public.check_totals() returns trigger language plpgsql security invoker set search_path='' as $$
declare available numeric;
begin
 if exists(select from (
 select fund, case when kind='allocate' then amount else -amount end as delta from public.effective where owner=new.owner and kind in ('allocate','withdraw','deploy','move')
 union all select details->>'target',amount from public.effective where owner=new.owner and kind='move'
 ) movements group by fund having sum(delta)<0) then raise exception 'Insufficient reserve'; end if;
 if exists(select from public.effective r left join public.effective e on e.owner=r.owner and e.id=r.related and e.kind='expense' where r.owner=new.owner and r.kind='refund' group by r.related,e.amount having sum(r.amount)>coalesce(e.amount,0)) then raise exception 'Reverse linked refunds first or reduce refund'; end if;
 select sum(case when kind in ('opening','received','refund','withdraw') then amount when kind in ('expense','allocate') then -amount else 0 end) into available from public.effective where owner=new.owner;
 if available<0 and new.kind='allocate' then raise exception 'Insufficient spendable balance'; end if;
 if available<0 and not new.acknowledged and new.kind in ('void','expense','received','refund','withdraw','deploy') then raise exception 'Shortfall: acknowledge protected funds risk'; end if;
 return null;
end $$;
create trigger check_totals after insert on public.journal for each row execute function public.check_totals();
