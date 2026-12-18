import React, { useEffect, useRef, useState } from 'react';
import { readSignInLink } from './emailLink.ts';
import { brand, words } from './config.ts';
import { athleteView, dateKey, type State, type Session } from './model.ts';
import { fictional } from './demo.ts';
import { client, loadTeam, saveTeam } from './cloud.ts';
import { Dashboard } from './Dashboard.tsx';
import { Calendar } from './Calendar.tsx';
import { Roster, Groups, Meets, History, Profile } from './Management.tsx';
import { Builder, type Save } from './Builder.tsx';
import { Recording } from './Recording.tsx';
import { Mark, Icon, Field, Modal, type Page } from './ui.tsx';
const localKey = 'untitled-track.fictional.v1';
type Team = {
    id: string;
    name: string;
    role: string;
};
async function signOut() {
    for (const key of Object.keys(sessionStorage))
        if (key.startsWith('ut.draft.'))
            sessionStorage.removeItem(key);
    await client!.auth.signOut();
}
function Auth() {
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    return <main className="auth panel">
    <Mark />
    <h1>
    {brand.name}
    </h1>
    <h2>Team sign-in</h2>
    <form onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get('email'));
            setBusy(true);
            try {
                const { error } = await client!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: location.href.split('#')[0] } });
                if (error) throw error;
                setMessage('Email sent. On your phone, press and hold the link in the email, copy it, then return here.');
            } catch (error) {
                setMessage((error as Error).message);
            } finally {
                setBusy(false);
            }
        }}>
    <Field label="Invited email address">
    <input type="email" name="email" required/>
    </Field>
    <button className="primary" disabled={busy}>Send sign-in link</button>
    </form>
    <p>Using the Home Screen app? Press and hold the sign-in link in your email, choose Copy Link, then paste it below.</p>
    <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        try {
            const token = readSignInLink(String(new FormData(form).get('link')), import.meta.env.VITE_SUPABASE_URL);
            const { error } = await client!.auth.verifyOtp({ token_hash: token, type: 'magiclink' });
            if (error) throw error;
            form.reset();
        } catch (error) {
            setMessage((error as Error).message);
        } finally {
            setBusy(false);
        }
    }}>
    <Field label="Sign-in link from your email">
    <input type="password" autoComplete="off" name="link" required />
    </Field>
    <button className="primary" disabled={busy}>Sign in on this device</button>
    </form>
    <p role="status">
    {message}
    </p>
    </main>;
}
export function App() {
    const [user, setUser] = useState<string | null | undefined>(undefined);
    const [teams, setTeams] = useState<Team[] | null>(null);
    const [team, setTeam] = useState('');
    const [data, setData] = useState<State | null>(null);
    const [error, setError] = useState('');
    const [retry, setReload] = useState(0);
    const identity = useRef<string | null>(null);
    useEffect(() => {
        if (!client) {
            try {
                const raw = localStorage.getItem(localKey);
                const s = raw ? JSON.parse(raw) : fictional();
                if (!raw)
                    localStorage.setItem(localKey, JSON.stringify(s));
                setData(s);
            }
            catch {
                setError('Could not open the local demonstration notebook. Check browser storage.');
            }
            return;
        }
        const sub = client.auth.onAuthStateChange((_event, session) => {
            const next = session?.user.id ?? null;
            if (identity.current !== next) {
                identity.current = next;
                setTeams(null);
                setTeam('');
                setData(null);
                setError('');
            }
            setUser(next);
        });
        return () => sub.data.subscription.unsubscribe();
    }, []);
    useEffect(() => {
        if (!client || !user)
            return;
        let alive = true;
        setTeams(null);
        setTeam('');
        setData(null);
        void (async () => {
            try {
                const { data, error } = await client!.from('memberships').select('team_id, role, teams(name)').eq('user_id', user);
                if (error)
                    throw error;
                const list = (data ?? []).map(r => ({ id: r.team_id, role: r.role, name: (r.teams as unknown as {
                        name: string;
                    }).name }));
                if (alive) {
                    setTeams(list);
                    setTeam(list[0]?.id ?? '');
                }
            }
            catch (err) {
                if (alive)
                    setError(String((err as Error).message));
            }
        })();
        return () => {
            alive = false;
        };
    }, [user, retry]);
    useEffect(() => {
        if (!client || !team)
            return;
        let alive = true;
        setData(null);
        loadTeam(team).then(d => {
            if (alive)
                setData(d);
        }).catch(e => {
            if (alive)
                setError(e.message);
        });
        return () => {
            alive = false;
        };
    }, [team, retry]);
    if (client && user === null)
        return <Auth />;
    if (error || !data || client && (!user || !teams?.some(t => t.id === team)))
        return <main className="auth panel">
        <Mark />
        <h1>
        {brand.name}
        </h1>
        <p role="status">
        {error || (teams?.length === 0 ? 'Your account needs an invited team membership.' : 'Opening notebook…')}
        </p>
            {client && <button onClick={() => {
                    setError('');
                    setReload(retry + 1);
                }}>Reload membership</button>}
        {client && user && <button onClick={() => signOut()}>Sign out</button>}
        </main>;
    return <Notebook key={(user ?? 'demo') + team} initial={data} team={teams?.find(x => x.id === team) ?? { id: 'demo', name: brand.name, role: 'coach' }} teams={teams ?? []} choose={id => {if(id !== team){setData(null);setTeam(id)}}} user={user ?? ''}/>;
}
function Notebook({ initial, team, teams, choose, user }: {
    initial: State;
    team: Team;
    teams: Team[];
    choose: (id: string) => void;
    user: string;
}) {
    const [state, setNotebook] = useState(initial);
    const ref = useRef(initial);
    const queue = useRef(Promise.resolve());
    const [page, setPage] = useState<Page>(team.role === 'coach' ? 'Overview' : 'Today');
    const [preview, setAthletePreview] = useState('');
    const [sid, setSessionId] = useState('');
    const [profile, setProfileId] = useState('');
    const [builder, setBuilder] = useState<{
        day: string;
        copy?: Session;
        editing?: boolean;
    } | null>(null);
    const [mobile, setMobileMenu] = useState(false);
    const [error, setError] = useState('');
    const [saving, setPending] = useState(0);
    const [light, setLight] = useState(localStorage.getItem('ut.appearance') === 'light');
    const coach = team.role === 'coach' && !preview;
    const personal = preview || state.athletes.find(a => a.user_id === user)?.id || '';
    const s = coach ? state : athleteView(state, personal);
    const session = s.sessions.find(x => x.id === sid);
    const athlete = s.athletes.find(a => a.id === profile);
    useEffect(() => {
        document.documentElement.dataset.theme = light ? 'light' : 'dark';
        localStorage.setItem('ut.appearance', light ? 'light' : 'dark');
    }, [light]);
    useEffect(() => {
        if (client)
            return;
        function sync(e: StorageEvent) {
            if (e.key === localKey && e.newValue) {
                try {
                    ref.current = JSON.parse(e.newValue);
                    setNotebook(ref.current);
                }
                catch {
                    setError('Unable to read changed notebook.');
                }
            }
        }
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, []);
    const save: Save = async (change) => {
        if (!coach)
            return false;
        setPending(n => n + 1);
        let ok = false;
        async function run() {
            try {
                const old = ref.current;
                const d = structuredClone(old);
                change(d);
                if (client) {
                    ref.current = await saveTeam(team.id, old, d);
                }
                else {
                    if (localStorage.getItem(localKey) !== JSON.stringify(old))
                        throw Error('Notebook changed in another tab. Reload and retry.');
                    localStorage.setItem(localKey, JSON.stringify(d));
                    ref.current = d;
                }
                setNotebook(ref.current);
                setError('');
                ok = true;
            }
            catch (e) {
                setError((e as Error).message ?? 'Could not save. Please retry.');
            }
            finally {
                setPending(n => n - 1);
            }
        }
        const write = async (): Promise<void> => {
            if (!client && navigator.locks) {
                await navigator.locks.request(localKey, run);
            } else {
                await run();
            }
        };
        queue.current = queue.current.then(write, write);
        await queue.current;
        return ok;
    };
    function go(p: Page) {
        setPage(p);
        setMobileMenu(false);
        setSessionId('');
        setProfileId('');
        window.scrollTo(0, 0);
    }
    function switchView(a: string) {
        setAthletePreview(a);
        go(a ? 'Today' : 'Overview');
    }
    const nav: Page[] = coach ? ['Overview', 'Calendar', 'Athletes', 'Groups', 'Results', 'Competitions', 'Settings'] : ['Today', 'Calendar', 'My Results', 'Profile'];
    const sessionOpen = (x: Session) => {
        setProfileId('');
        setSessionId(x.id);
    };
    return <div className="shell min-h-screen">
    <aside className={'sidebar ' + (mobile ? 'exposed' : '')}>
    <div className="wordmark">
    <Mark />
    <button className="mobile-close" aria-label="Close navigation" onClick={() => setMobileMenu(false)}>
    <Icon name="close"/>
    </button>
    </div>
    <div className="team">
    <span className="team-icon">
    <Icon name="flag"/>
    </span>
    <div>
    <strong>
    {team.name}
    </strong>
    <small>Team workspace</small>
    </div>
    </div>
    <div className="nav-caption">Workspace</div>
    <nav>
        {nav.map(p => <button key={p} className={p === page ? 'active' : ''} onClick={() => go(p)}>
        <Icon name={p}/>
        {words.en[p]}
        </button>)}
    </nav>
    <div className="sidebar-bottom">
    {!client && <div className="demo-tag"><i /> Fictional demo</div>}
    <div className="persona">
    <span className="avatar">
    {coach ? 'C' : s.athletes[0]?.name[0] ?? 'A'}
    </span>
    <div>
    <strong>
    {coach ? 'Coach workspace' : s.athletes[0]?.name ?? 'Athlete'}
    </strong>
    <small>
    {coach ? 'Team coach' : 'Athlete view'}
    </small>
    </div>
    </div>
    </div>
    </aside>

    <div className="workspace min-w-0">
    <header className="topbar">
    <div className="crumb select-none">
    <Icon name="flag" size={15}/>
    <span className="desktop-crumb">Workspace</span>
    <span className="mobile-brand">
    {brand.shortName}
    </span>
    <i>/</i>
    <b>
    {page}
    </b>
    </div>
    <div className="row">
    <span className="system-state" role="status">
    <i />
    {error ? 'Save error' : saving ? 'Saving…' : client ? 'Team notebook' : 'Local demo'}
    </span>
    <button aria-label="Toggle light appearance" onClick={() => setLight(!light)}>
    <Icon name="sun" size={17}/>
    </button>
    {preview && <button onClick={() => switchView('')}>Coach view</button>}
    </div>
    </header>

    <main>
        {error && <div className="error" role="alert">
        {error}
        </div>}
        {page === 'Overview' || page === 'Today' ? <Dashboard s={s} day={dateKey()} coach={coach} open={sessionOpen} go={go} newSession={() => setBuilder({ day: dateKey() })}/> : <><div className="page-title">
        <div className="eyebrow">
        {team.name}
        </div>
        <h1>
        {page}
        </h1>
        </div>
        {page === 'Calendar' && <Calendar s={s} coach={coach} open={sessionOpen} create={day => setBuilder({ day })}/>}
        {page === 'Athletes' && coach && <Roster s={s} save={save} show={a => setProfileId(a.id)}/>}
        {page === 'Groups' && coach && <Groups s={s} save={save}/>}
        {(page === 'Results' || page === 'My Results') && <History s={s}/>}
        {page === 'Competitions' && coach && <Meets s={s} save={save}/>}
            {page === 'Profile' && <>{s.athletes[0] ? <><h2>
                {s.athletes[0].name}
                </h2><Profile s={s} a={s.athletes[0]} open={sessionOpen}/></> : <p>No linked athlete profile.</p>}{client && <button onClick={() => signOut()}>Sign out</button>}</>}
            {page === 'Settings' && <div className="panel settings">
            <h2>Workspace settings</h2>
            <Field label="Appearance">
            <select value={light ? 'Light' : 'Dark'} onChange={e => setLight(e.target.value === 'Light')}>
            <option>Dark</option>
            <option>Light</option>
            </select>
            </Field>
                {!client ? <><h3>Fictional demonstration</h3><p>This notebook is stored in this browser. Use fictional athlete information here.</p><Field label="Preview athlete view">
                <select defaultValue="" onChange={e => switchView(e.target.value)}>
                <option value="">Select an athlete</option>
                    {state.athletes.map(a => <option value={a.id} key={a.id}>
                    {a.name}
                    </option>)}
                </select>
                </Field></> : <><Field label="Team workspace">
                <select value={team.id} onChange={e => choose(e.target.value)}>
                    {teams.map(t => <option key={t.id} value={t.id}>
                    {t.name}
                    </option>)}
                </select>
                </Field><button onClick={() => signOut()}>Sign out</button></>}
            <small>{brand.name} · v{brand.version}</small>
            </div>}</>}
    </main>
    </div>

    <nav className="bottomnav">
        {nav.slice(0, 4).map(p => <button key={p} className={p === page ? 'active' : ''} onClick={() => go(p)}>
        <Icon name={p}/>
        {p}
        </button>)}
    {coach && <button onClick={() => setMobileMenu(!mobile)}><Icon name="menu"/>More</button>}
    </nav>

        {session && !builder && <Modal title={session.title} close={() => setSessionId('')}>
        <Recording s={s} session={session} coach={coach} save={save} scope={'ut.draft.' + team.id + ':' + user} editPlan={() => setBuilder({ day: session.day, copy: session, editing: true })} copy={() => setBuilder({ day: dateKey(), copy: session })}/>
            {error && <div className="error" role="alert">
            {error}
            </div>}
        <small role="status">
        {saving ? 'Saving…' : error ? 'Save failed' : client ? 'Team notebook' : 'Saved locally'}
        </small>
        </Modal>}

        {builder && coach && <Modal title={builder.editing ? 'Edit session plan' : builder.copy ? 'Duplicate session' : 'New training session'} close={() => setBuilder(null)}>
        <Builder s={s} save={save} {...builder} done={() => {
                setBuilder(null);
                setSessionId('');
            }}/>
            {error && <p role="alert">
            {error}
            </p>}
        </Modal>}

        {athlete && <Modal title={athlete.name} close={() => setProfileId('')}>
        <Profile s={s} a={athlete} open={sessionOpen}/>
        </Modal>}
    </div>;
}
