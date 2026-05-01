create extension if not exists pgcrypto;

create table if not exists auth_users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    full_name text not null,
    phone text,
    role text not null default 'user' check (role in ('user', 'admin')),
    is_active boolean not null default true,
    company_id uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    last_login timestamptz
);

create table if not exists tasks (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth_users(id) on delete cascade,
    title text not null,
    description text,
    status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
    priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
    due_date date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);