import { locale } from './config.ts';
import React, { useEffect, useRef } from 'react';
import { LayoutDashboard, CalendarDays, Users, Layers3, ChartNoAxesColumnIncreasing, Trophy, Settings2, Flag, Timer, MapPin, Plus, ChevronRight, ChevronLeft, ArrowUpRight, ArrowRight, Activity, Clock3, Check, Menu, X, Download, Sun, UserRound, NotebookPen, Copy, TrendingUp, SlidersHorizontal } from 'lucide-react';
const icons = { Overview: LayoutDashboard, Calendar: CalendarDays, Athletes: Users, Groups: Layers3, Results: ChartNoAxesColumnIncreasing, Competitions: Trophy, Settings: Settings2, flag: Flag, timer: Timer, pin: MapPin, plus: Plus, next: ChevronRight, prev: ChevronLeft, external: ArrowUpRight, arrow: ArrowRight, activity: Activity, clock: Clock3, check: Check, menu: Menu, close: X, download: Download, sun: Sun, Profile: UserRound, Today: NotebookPen, 'My Results': ChartNoAxesColumnIncreasing, copy: Copy, trend: TrendingUp, filter: SlidersHorizontal };
export function Icon({ name, size = 18 }: {
    name: keyof typeof icons;
    size?: number;
}) {
    const I = icons[name];
    return <I size={size} strokeWidth={1.65} aria-hidden="true"/>;
}
export function Mark() {
    return <span className="mark" aria-hidden="true">
    <i />
    <i />
    <i />
    </span>;
}
export function Track({ tone = 0 }: {
    tone?: number;
}) {
    return <div aria-hidden="true" className={'track-art art' + tone}>
    {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ inset: i * 7 }}/>)}
    </div>;
}
export function Modal({ title, close, children }: {
    title: string;
    close: () => void;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const d = ref.current!;
        d.showModal();
        return () => d.close();
    }, []);
    return <dialog ref={ref} onCancel={close}>
    <header>
    <h2>
    {title}
    </h2>
    <button aria-label="Close dialog" onClick={close}>
    <Icon name="close"/>
    </button>
    </header>
    {children}
    </dialog>;
}
export function Field({ label, children }: {
    label: string;
    children: React.ReactNode;
}) {
    return <label className="field">
    {label}
    {children}
    </label>;
}
export function Badge({ status }: {
    status: string;
}) {
    return <span className={'badge ' + status.toLowerCase()}>
    <i />
    {status}
    </span>;
}
export function fmt(day: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
    return new Date(day + 'T12:00:00').toLocaleDateString(locale, opts);
}
export type Page = 'Overview' | 'Calendar' | 'Athletes' | 'Groups' | 'Results' | 'Competitions' | 'Settings' | 'Today' | 'My Results' | 'Profile';
export const tones = ['sage', 'violet', 'peach'];
