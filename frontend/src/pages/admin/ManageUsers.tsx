import { useState } from 'react';
import Icon from '../../components/Icon.tsx';
import { useTransit } from '../../context/TransitContext.tsx';
import { api } from '../../services/api.ts';

export default function ManageUsers() {
  const { buses, users, setUsers, notify, adminSearch } = useTransit();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [bus, setBus] = useState(buses[0]?.bus_number || '12');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const newUser = { name: name.trim(), mobile: mobile.trim(), bus };
      const result = await api.addUser(newUser);
      setUsers((current) => [{ ...newUser, ...(result.data || {}), id: result.data?.id || `local-${Date.now()}` }, ...current]);
      setName(''); setMobile('');
      notify('User added');
    } catch (error) { notify(`Could not add user: ${error.message}`); }
    finally { setBusy(false); }
  };
  const visibleUsers = users.filter((item) => `${item.name || item.full_name} ${item.mobile} ${item.bus || item.bus_number}`.toLowerCase().includes(adminSearch.toLowerCase()));
  return <main className="flex flex-col gap-lg p-lg lg:p-2xl">
    <div><h1 className="font-headline text-headline-lg">Users</h1><p className="font-body text-body-md text-on-surface-variant">Add users and assign their regular campus bus.</p></div>
    <section className="rounded-md border border-outline-variant bg-surface p-lg shadow-sm"><h2 className="mb-md font-title text-title-md">Add User</h2><form className="grid gap-md md:grid-cols-4" onSubmit={submit}><label className="flex flex-col gap-xs font-label text-label-md">User name<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setName(event.target.value)} placeholder="Full name" required value={name} /></label><label className="flex flex-col gap-xs font-label text-label-md">Mobile number<input className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setMobile(event.target.value)} placeholder="+91 98421 00000" required value={mobile} /></label><label className="flex flex-col gap-xs font-label text-label-md">Assigned bus<select className="rounded border border-outline-variant bg-surface-container px-md py-sm font-body text-body-md" onChange={(event) => setBus(event.target.value)} value={bus}>{buses.map((item) => <option key={item.id} value={item.bus_number}>Bus {item.bus_number}</option>)}</select></label><button className="mt-auto flex items-center justify-center gap-sm rounded-md bg-primary px-lg py-sm font-label text-label-md text-on-primary disabled:opacity-60" disabled={busy} type="submit"><Icon>person_add</Icon>Add user</button></form></section>
    <section className="overflow-hidden rounded-md border border-outline-variant bg-surface shadow-sm"><div className="border-b border-outline-variant p-lg"><h2 className="font-title text-title-md">Users ({visibleUsers.length})</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left"><thead className="bg-surface-container font-label text-label-md"><tr><th className="p-md">User</th><th className="p-md">Mobile</th><th className="p-md">Assigned Bus</th></tr></thead><tbody>{visibleUsers.map((item) => <tr className="border-t border-outline-variant font-body text-body-md" key={item.id}><td className="p-md">{item.name || item.full_name}</td><td className="p-md">{item.mobile}</td><td className="p-md font-mono">Bus {item.bus || item.bus_number}</td></tr>)}</tbody></table></div></section>
  </main>;
}
