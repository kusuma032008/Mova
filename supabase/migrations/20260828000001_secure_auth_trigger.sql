-- Update auth trigger to force 'user' role default and prevent self-promotion during signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone, role, preferences)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'user'::public.app_role, -- Always force standard commuter 'user' role
    '{}'::jsonb
  )
  on conflict (id) do nothing; -- Safely handle duplicate triggers
  return new;
exception
  when others then
    -- Fail safe, log warning trace or return
    return new;
end;
$$ language plpgsql security definer;
