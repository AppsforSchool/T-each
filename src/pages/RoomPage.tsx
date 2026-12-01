import type { Timestamp } from 'firebase/firestore'
import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { RoomDoc } from '../../shared/types'
import { ApiError, apiFetch } from '../api'
import { useAuth } from '../auth'
import { Header } from '../components/Header'
import { RoomWorkspace } from '../components/RoomWorkspace'
import { db } from '../firebase'
import { partnerIdOf, respondToInvite, startDirectRoom, typeLabel, useRoomTitle } from '../lib/rooms'
import { useUser } from '../lib/users'

function PersonRow({ id, state, isHost, isMe }: { id: string; state: 'member' | 'invited' | 'declined'; isHost: boolean; isMe: boolean }) {
	const u = useUser(id)
	return (
		<div className="user-row">
			{u?.imageUrl ? <img className="avatar" src={u.imageUrl} alt="" /> : <div className="avatar" />}
			<div className="user-row-text" style={{ flex: 1 }}>
				<b>{u?.name ?? '…'}</b> {isMe && <span className="muted">（あなた）</span>}
				{isHost && <span className="muted"> ホスト</span>}
			</div>
			{state === 'member' && <span className="badge active">参加中</span>}
			{state === 'invited' && <span className="badge requested">招待中</span>}
			{state === 'declined' && <span className="badge declined">辞退</span>}
		</div>
	)
}

function Shell({ children }: { children: React.ReactNode }) {
	return (
		<>
			<Header />
			<main className="page page-wide">{children}</main>
		</>
	)
}

// ルームの画面。招待された人は、承認するまで、中身（チャット・ボード）を見られない。
export function RoomPage() {
	const { id } = useParams()
	const { userId } = useAuth()
	const navigate = useNavigate()
	const [room, setRoom] = useState<RoomDoc<Timestamp> | null | 'notfound'>(null)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const title = useRoomTitle(room && room !== 'notfound' ? room : { type: 'direct', name: '', directKey: null }, userId)
	const host = useUser(room && room !== 'notfound' ? room.hostId : null)

	useEffect(() => {
		if (!id) return
		setRoom(null)
		return onSnapshot(
			doc(db, 'teach_rooms', id),
			(snap) => setRoom(snap.exists() ? (snap.data() as RoomDoc<Timestamp>) : 'notfound'),
			() => setRoom('notfound') // 見る権限がない（招待されていない・辞退した・退出した）場合も、ここに来る
		)
	}, [id])

	const run = async (job: () => Promise<unknown>, after?: () => void) => {
		setBusy(true)
		setError(null)
		try {
			await job()
			after?.()
		} catch (e) {
			setError(e instanceof ApiError ? e.message : '操作できませんでした')
		} finally {
			setBusy(false)
		}
	}

	if (room === null)
		return (
			<Shell>
				<p className="muted">読み込み中…</p>
			</Shell>
		)
	if (room === 'notfound' || !userId)
		return (
			<Shell>
				<section className="card">
					<p>ルームが見つかりません。削除された、または、参加していない可能性があります。</p>
					<p style={{ marginTop: 8 }}>
						<Link to="/">ホームへ</Link>
					</p>
				</section>
			</Shell>
		)

	// ---- 招待された人：返事をするまで、中身は見えない ----
	if (room.invitedIds.includes(userId) && !room.memberIds.includes(userId)) {
		return (
			<Shell>
				<section className="card">
					<h2>招待が届いています</h2>
					<p style={{ marginTop: 6 }}>
						{host?.name ?? '…'}さんから、
						{room.type === 'group' ? `グループ「${room.name}」` : '個人のルーム'}に、招待されています。
					</p>
					<p className="muted">承認すると、これまでのやり取りも含めて、チャットとボードを見られます。</p>
					{error && <p className="error">{error}</p>}
					<p className="actions" style={{ marginTop: 10 }}>
						<button className="btn" disabled={busy} onClick={() => run(() => respondToInvite(id!, true))}>
							承認する
						</button>
						<button className="btn ghost" disabled={busy} onClick={() => run(() => respondToInvite(id!, false), () => navigate('/'))}>
							拒否する
						</button>
					</p>
				</section>
			</Shell>
		)
	}

	if (!room.memberIds.includes(userId))
		return (
			<Shell>
				<section className="card">
					<p>このルームには、参加していません。</p>
					<p style={{ marginTop: 8 }}>
						<Link to="/">ホームへ</Link>
					</p>
				</section>
			</Shell>
		)

	// ---- 参加している人 ----
	const isHost = room.hostId === userId
	const partnerId = partnerIdOf(room, userId)
	const partnerDeclined = room.type === 'direct' && !!partnerId && room.declinedIds.includes(partnerId)

	const remove = () => {
		if (!window.confirm('このグループを削除しますか？チャットも、すべて消えます。')) return
		void run(() => apiFetch(`/api/rooms/${id}/delete`, { method: 'POST' }), () => navigate('/'))
	}
	const leave = () => {
		if (!window.confirm('このグループから退出しますか？')) return
		void run(() => apiFetch(`/api/rooms/${id}/leave`, { method: 'POST' }), () => navigate('/'))
	}

	return (
		<Shell>
			<section className="card">
				<p>
					<Link to="/" className="muted">
						← ホームへ
					</Link>
				</p>
				<h2 style={{ marginTop: 6 }}>
					{title} <span className="badge ended">{typeLabel(room.type)}</span>
				</h2>

				{room.type === 'direct' && room.invitedIds.length > 0 && (
					<p className="notice">
						相手の返事を待っています。返事の前でも使えますが、相手が承認するまで、相手には中身が見えません。
					</p>
				)}
				{partnerDeclined && isHost && <p className="notice">相手は、招待を辞退しました。</p>}
				{error && <p className="error">{error}</p>}

				<div style={{ marginTop: 8 }}>
					{room.memberIds.map((m) => (
						<PersonRow key={m} id={m} state="member" isHost={m === room.hostId} isMe={m === userId} />
					))}
					{room.invitedIds.map((m) => (
						<PersonRow key={m} id={m} state="invited" isHost={false} isMe={false} />
					))}
					{room.declinedIds.map((m) => (
						<PersonRow key={m} id={m} state="declined" isHost={false} isMe={false} />
					))}
				</div>

				<p className="actions" style={{ marginTop: 10 }}>
					{partnerDeclined && (
						<button className="btn small" disabled={busy} onClick={() => run(() => startDirectRoom(partnerId!))}>
							もう一度、招待する
						</button>
					)}
					{room.type === 'group' && isHost && (
						<button className="btn ghost small" disabled={busy} onClick={remove}>
							このグループを削除する
						</button>
					)}
					{room.type === 'group' && !isHost && (
						<button className="btn ghost small" disabled={busy} onClick={leave}>
							このグループから退出する
						</button>
					)}
				</p>
			</section>

			<RoomWorkspace roomId={id!} room={room} />
		</Shell>
	)
}
