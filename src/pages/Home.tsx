import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth'
import { Header } from '../components/Header'
import { LoadingOverlay } from '../components/LoadingOverlay'
import { BoardsPanel } from '../components/BoardsPanel'
import { ProfileTap } from '../components/ProfileTap'
import { SegmentedTabs } from '../components/SegmentedTabs'
import { isSessionUnread, SessionList, useSessions } from '../components/SessionList'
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
				<p className="muted">
					<ProfileTap userId={row.data.hostId}>{host?.name ?? '…'}さん</ProfileTap>からの招待
				</p>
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

type HomeTab = 'requests' | 'groups' | 'boards'
const TAB_KEY = 'teach:homeTab'
const readTab = (): HomeTab => {
	try {
		const v = localStorage.getItem(TAB_KEY)
		return v === 'groups' || v === 'boards' ? v : 'requests'
	} catch {
		return 'requests'
	}
}

// ホーム：「依頼」「グループ」「公開ホワイトボード」の3つのタブ。選んだタブは、次に開いたときも、覚えている。
//   依頼：自分の依頼・セッション（1対1）。個人とのやり取りは、「依頼」から始める。
//   グループ：グループ（ルーム）と、届いているグループの招待。
//   公開ホワイトボード：みんなの公開ホワイトボードと、自分のボードをつくる画面。
export function Home() {
	const { userId } = useAuth()
	const navigate = useNavigate()
	const sessions = useSessions()
	const { rooms, error: roomsError } = useMyRooms()
	const [tab, setTab] = useState<HomeTab>(readTab)
	useEffect(() => {
		try {
			localStorage.setItem(TAB_KEY, tab)
		} catch {
			// 保存できなくても、使える
		}
	}, [tab])

	// ルームは、グループだけを出す（以前の個人のルームは、出さない）
	const groups = (rooms ?? []).filter((r) => r.data.type === 'group')
	const invites = groups.filter((r) => userId && r.data.invitedIds.includes(userId))
	invites.sort((a, b) => b.data.createdAt.toMillis() - a.data.createdAt.toMillis())
	const mine = groups.filter((r) => userId && r.data.memberIds.includes(userId))
	mine.sort((a, b) => b.data.lastActivityAt.toMillis() - a.data.lastActivityAt.toMillis())

	// タブの赤い丸：依頼＝承認待ちの依頼か、新着がある／グループ＝招待か、新着がある
	const requestsBadge = (sessions.rows ?? []).some(
		(r) => (r.data.status === 'requested' && r.data.tutorId === userId) || isSessionUnread(r.data, userId)
	)
	const groupsBadge = invites.length > 0 || mine.some((r) => isUnread(r.data, userId))

	const failed = sessions.error || roomsError
	const loaded = (sessions.rows !== null ? 1 : 0) + (rooms !== null ? 1 : 0)
	const loading = tab !== 'boards' && !failed && loaded < 2

	return (
		<>
			<Header />
			<main className="page">
				<SegmentedTabs
					items={[
						{ id: 'requests', label: '依頼', badge: requestsBadge },
						{ id: 'groups', label: 'グループ', badge: groupsBadge },
						{ id: 'boards', label: '公開ホワイトボード' },
					]}
					active={tab}
					onChange={setTab}
				/>

				{tab !== 'boards' && failed && <p className="error">読み込めませんでした。通信を確認して、再読み込みしてください。</p>}
				{loading && (
					<LoadingOverlay
						text={loaded === 0 ? '依頼・グループを読み込んでいます｡' : '残りを読み込んでいます (1/2)｡'}
						percent={30 + loaded * 30}
						ceiling={40 + loaded * 40}
					/>
				)}

				{tab === 'requests' && (
					<>
						<section className="card actions">
							<button className="btn" onClick={() => navigate('/users')}>
								依頼する
							</button>
						</section>
						{sessions.rows && <SessionList rows={sessions.rows} />}
						{sessions.rows && sessions.rows.length === 0 && (
							<section className="card">
								<p className="muted">まだ依頼はありません。「依頼する」から相手を選んで、依頼を送れます。</p>
							</section>
						)}
					</>
				)}

				{tab === 'groups' && (
					<>
						<section className="card actions">
							<button className="btn" onClick={() => navigate('/rooms/new')}>
								グループをつくる
							</button>
						</section>
						{invites.length > 0 && (
							<section className="card">
								<h2>グループの招待が届いています</h2>
								{invites.map((r) => (
									<InviteItem key={r.id} row={r} />
								))}
							</section>
						)}
						{mine.length > 0 && (
							<section className="card">
								<h2>
									グループ <span className="muted">{mine.length}</span>
								</h2>
								{mine.map((r) => (
									<RoomItem key={r.id} row={r} />
								))}
							</section>
						)}
						{rooms && invites.length === 0 && mine.length === 0 && (
							<section className="card">
								<p className="muted">まだグループはありません。「グループをつくる」から、始められます。</p>
							</section>
						)}
					</>
				)}

				{tab === 'boards' && <BoardsPanel />}
			</main>
		</>
	)
}
