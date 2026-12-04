import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth'
import { Header } from '../components/Header'
import { LoadingOverlay } from '../components/LoadingOverlay'
import { isUnread, respondToInvite, type RoomRow, typeLabel, useMyRooms, useRoomTitle } from '../lib/rooms'
import { useUser } from '../lib/users'

function InviteItem({ row }: { row: RoomRow }) {
	const { userId } = useAuth()
	const navigate = useNavigate()
	const host = useUser(row.data.hostId)
	const title = useRoomTitle(row.data, userId)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const answer = async (accept: boolean) => {
		setBusy(true)
		setError(null)
		try {
			await respondToInvite(row.id, accept)
			if (accept) navigate(`/r/${row.id}`)
		} catch (e) {
			setError(e instanceof ApiError ? e.message : '返事を送れませんでした')
			setBusy(false)
		}
	}

	return (
		<div className="user-row">
			<div className="user-row-text" style={{ flex: 1 }}>
				<p>
					<b>{row.data.type === 'group' ? row.data.name : `${title}さんとの個人ルーム`}</b>{' '}
					<span className="badge requested">{typeLabel(row.data.type)}</span>
				</p>
				<p className="muted">{host?.name ?? '…'}さんからの招待</p>
				{error && <p className="error">{error}</p>}
			</div>
			<div className="actions">
				<button className="btn small" disabled={busy} onClick={() => answer(true)}>
					承認
				</button>
				<button className="btn small ghost" disabled={busy} onClick={() => answer(false)}>
					拒否
				</button>
			</div>
		</div>
	)
}

function RoomItem({ row }: { row: RoomRow }) {
	const { userId } = useAuth()
	const navigate = useNavigate()
	const title = useRoomTitle(row.data, userId)
	const unread = isUnread(row.data, userId)
	const pending = row.data.invitedIds.length
	const declined = row.data.declinedIds.length
	return (
		<div className="user-row clickable" onClick={() => navigate(`/r/${row.id}`)}>
			<div className="user-row-text" style={{ flex: 1 }}>
				<p>
					<b>{title}</b> <span className="badge ended">{typeLabel(row.data.type)}</span>
					{row.data.type === 'group' && <span className="muted"> {row.data.memberIds.length}人</span>}
				</p>
				<p className="muted">
					{row.data.lastActivityAt.toDate().toLocaleString('ja-JP', { dateStyle: 'short', timeStyle: 'short' })}
					{pending > 0 && `　招待中 ${pending}人`}
					{declined > 0 && `　辞退 ${declined}人`}
				</p>
			</div>
			{unread && <span className="badge new">新着</span>}
		</div>
	)
}

// ホーム：自分のルーム（個人・グループ）と、届いている招待
export function Home() {
	const { userId } = useAuth()
	const navigate = useNavigate()
	const { rooms, error } = useMyRooms()

	const invites = (rooms ?? []).filter((r) => userId && r.data.invitedIds.includes(userId))
	invites.sort((a, b) => b.data.createdAt.toMillis() - a.data.createdAt.toMillis())
	const mine = (rooms ?? []).filter((r) => userId && r.data.memberIds.includes(userId))
	mine.sort((a, b) => b.data.lastActivityAt.toMillis() - a.data.lastActivityAt.toMillis())

	return (
		<>
			<Header />
			<main className="page">
				<section className="card actions">
					<button className="btn" onClick={() => navigate('/rooms/new')}>
						新しいルームをつくる
					</button>
					<button className="btn ghost" onClick={() => navigate('/boards')}>
						公開ホワイトボード
					</button>
				</section>

				{error && <p className="error">ルームを読み込めませんでした。</p>}
				{!error && rooms === null && <LoadingOverlay text="ルーム一覧を読み込んでいます｡" percent={30} ceiling={85} />}

				{invites.length > 0 && (
					<section className="card">
						<h2>招待が届いています</h2>
						{invites.map((r) => (
							<InviteItem key={r.id} row={r} />
						))}
					</section>
				)}

				{rooms && (
					<section className="card">
						<h2>ルーム</h2>
						{mine.length === 0 && <p className="muted">まだルームはありません。「新しいルームをつくる」から、始められます。</p>}
						{mine.map((r) => (
							<RoomItem key={r.id} row={r} />
						))}
					</section>
				)}
			</main>
		</>
	)
}
