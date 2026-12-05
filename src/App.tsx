import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { Home } from './pages/Home'
import { CallOverlay } from './components/CallOverlay'
import { LoadingOverlay } from './components/LoadingOverlay'
import { AppDialogHost } from './lib/appDialog'
import { ProfileViewerHost } from './lib/profileViewer'
import { useRecordTeachOpened } from './lib/teachOpened'
import { Login } from './pages/Login'
import { BoardPage } from './pages/BoardPage'
import { NewRequest } from './pages/NewRequest'
import { NewRoom } from './pages/NewRoom'
import { RoomPage } from './pages/RoomPage'
import { SessionPage } from './pages/SessionPage'
import { Users } from './pages/Users'

function RequireAuth({ children }: { children: ReactNode }) {
	const { user } = useAuth()
	return user ? <>{children}</> : <Navigate to="/login" replace />
}

export function App() {
	const { user, loading } = useAuth()
	useRecordTeachOpened()
	if (loading) return <LoadingOverlay text="Firebaseに接続しています｡" percent={10} ceiling={25} />
	return (
		<>
			{user && <CallOverlay />}
			<AppDialogHost />
			<ProfileViewerHost />
		<Routes>
			<Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
			<Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
			<Route path="/users" element={<RequireAuth><Users /></RequireAuth>} />
			<Route path="/new" element={<RequireAuth><NewRequest /></RequireAuth>} />
			<Route path="/s/:id" element={<RequireAuth><SessionPage /></RequireAuth>} />
			<Route path="/b/:id" element={<RequireAuth><BoardPage /></RequireAuth>} />
			<Route path="/rooms/new" element={<RequireAuth><NewRoom /></RequireAuth>} />
			<Route path="/r/:id" element={<RequireAuth><RoomPage /></RequireAuth>} />
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
		</>
	)
}
