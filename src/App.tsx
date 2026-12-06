import type { ReactNode } from 'react'
import { useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import { Home } from './pages/Home'
import { CallOverlay } from './components/CallOverlay'
import { ContinueAccountModal, GuestEntryModal, GuestNoticeModal } from './components/EntryModals'
import { TourOverlay } from './components/TourOverlay'
import { LoadingOverlay } from './components/LoadingOverlay'
import { AppDialogHost } from './lib/appDialog'
import { ProfileViewerHost } from './lib/profileViewer'
import { hasContinued } from './lib/entry'
import { useRecordTeachOpened } from './lib/teachOpened'
import { TrialBoard } from './pages/TrialBoard'
import { Login } from './pages/Login'
import { BoardPage } from './pages/BoardPage'
import { RoomPage } from './pages/RoomPage'
import { SessionPage } from './pages/SessionPage'

function RequireAuth({ children }: { children: ReactNode }) {
	const { user } = useAuth()
	return user ? <>{children}</> : <Navigate to="/login" replace />
}

/** 記録だけを行う（ログイン済みで、確認が済んだあとにだけ、置く） */
function Recorder() {
	useRecordTeachOpened()
	return null
}

/** 未ログインのときの入口：アカウントなしで試すか、ログインするか */
function GuestFlow() {
	const [stage, setStage] = useState<'ask' | 'notice' | 'board'>('ask')
	if (stage === 'board') return <TrialBoard />
	return (
		<>
			<div className="entry-bg" />
			{stage === 'ask' ? <GuestEntryModal onGuest={() => setStage('notice')} /> : <GuestNoticeModal onStart={() => setStage('board')} />}
		</>
	)
}

export function App() {
	const { user, userId, loading } = useAuth()
	const { pathname } = useLocation()
	const [, setConfirmedTick] = useState(0)
	if (loading) return <LoadingOverlay text="Firebaseに接続しています｡" percent={10} ceiling={25} />

	// 未ログイン（ログイン画面以外）：アカウントなしで試すか、ログインするか
	if (!user && pathname !== '/login') return <GuestFlow />

	// ログイン済みで、この端末で初めて：「このアカウントで続ける」の確認
	if (user && userId && !hasContinued(userId))
		return (
			<>
				<div className="entry-bg" />
				<ContinueAccountModal userId={userId} onContinue={() => setConfirmedTick((n) => n + 1)} />
			</>
		)

	return (
		<>
			{user && <Recorder />}
			{user && <CallOverlay />}
		<Routes>
			<Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
			<Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
			<Route path="/s/:id" element={<RequireAuth><SessionPage /></RequireAuth>} />
			<Route path="/b/:id" element={<RequireAuth><BoardPage /></RequireAuth>} />
			<Route path="/r/:id" element={<RequireAuth><RoomPage /></RequireAuth>} />
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
			{/* モーダルより手前に出すため、ルートよりあとに置く */}
			<ProfileViewerHost />
			<TourOverlay />
			<AppDialogHost />
		</>
	)
}
