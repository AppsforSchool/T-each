import type { ReactNode } from 'react'
import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { Home } from './pages/Home'
import { CallOverlay } from './components/CallOverlay'
import { ContinueAccountModal, GuestEntryModal, GuestNoticeModal } from './components/EntryModals'
import { LoginModal } from './components/LoginModal'
import { TourOverlay } from './components/TourOverlay'
import { LoadingOverlay } from './components/LoadingOverlay'
import { AppDialogHost } from './lib/appDialog'
import { ProfileViewerHost } from './lib/profileViewer'
import { hasContinued, takeJustLoggedOut } from './lib/entry'
import { useRecordTeachOpened } from './lib/teachOpened'
import { TrialBoard } from './pages/TrialBoard'
import { BoardPage } from './pages/BoardPage'
import { RoomPage } from './pages/RoomPage'
import { SessionPage } from './pages/SessionPage'

function RequireAuth({ children }: { children: ReactNode }) {
	const { user } = useAuth()
	return user ? <>{children}</> : <Navigate to="/" replace />
}

/** 記録だけを行う（ログイン済みで、確認が済んだあとにだけ、置く） */
function Recorder() {
	useRecordTeachOpened()
	return null
}

/**
 * 未ログインのときの入口。
 *   ・初めて：「ようこそ」（アカウントなしで利用する／ログイン）
 *   ・ログイン：モーダルで行う。「×」を押すと、「ようこそ」に戻る
 *   ・ログアウトした直後：試し利用の画面の上に、ログインのモーダルを出した状態にする
 */
function GuestFlow() {
	// ログアウトした直後かどうかは、最初の1回だけ、読む
	const [fromLogout] = useState(takeJustLoggedOut)
	const [stage, setStage] = useState<'ask' | 'notice' | 'board'>(fromLogout ? 'board' : 'ask')
	const [loginOpen, setLoginOpen] = useState(fromLogout)
	const closeLogin = () => {
		setLoginOpen(false)
		setStage('ask') // 「×」を押したら、「ようこそ」のモーダルに戻る
	}

	return (
		<>
			{stage === 'board' ? <TrialBoard onLogin={() => setLoginOpen(true)} /> : <div className="entry-bg" />}
			{!loginOpen && stage === 'ask' && <GuestEntryModal onGuest={() => setStage('notice')} onLogin={() => setLoginOpen(true)} />}
			{!loginOpen && stage === 'notice' && <GuestNoticeModal onStart={() => setStage('board')} />}
			{loginOpen && <LoginModal onClose={closeLogin} />}
		</>
	)
}

export function App() {
	const { user, userId, loading } = useAuth()
	const [, setConfirmedTick] = useState(0)
	if (loading) return <LoadingOverlay text="Firebaseに接続しています｡" percent={10} ceiling={25} />

	// 未ログイン：アカウントなしで試すか、ログインするか（ログインは、モーダルで行う）
	if (!user) return <GuestFlow />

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
