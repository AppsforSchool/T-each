import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import { replayTour } from '../lib/tour'
import { useUser } from '../lib/users'
import { ProfileModal } from './ProfileModal'
import { UserListModal } from './UserListModal'

/** ヘッダー右の「アカウント情報」ボタンと、押すと右から出るパネル（他のサイトと同じ作り）。 */
export function AccountMenu() {
	const { userId, logout } = useAuth()
	const me = useUser(userId)
	const [open, setOpen] = useState(false)
	const [busy, setBusy] = useState(false)
	// プロフィールのモーダル（userId：開く人。edit：編集モードで開くか）と、ユーザー一覧のモーダル
	const [profile, setProfile] = useState<{ userId: string; edit: boolean } | null>(null)
	const [listOpen, setListOpen] = useState(false)

	// Esc キーで閉じる
	useEffect(() => {
		if (!open) return
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
		document.addEventListener('keydown', onKey)
		return () => document.removeEventListener('keydown', onKey)
	}, [open])

	return (
		<>
			<button className="account-button" data-tour="account" onClick={() => setOpen(true)}>
				アカウント情報
			</button>

			<div className={`drawer-overlay ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} />
			<aside className={`drawer ${open ? 'is-open' : ''}`} aria-hidden={!open} aria-label="アカウント設定">
				<div className="drawer-header">
					<p>アカウント設定</p>
					<span
						className="drawer-close-button"
						role="button"
						tabIndex={0}
						aria-label="閉じる"
						onClick={() => setOpen(false)}
						onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpen(false)}
					>
						&times;
					</span>
				</div>
				<div className="drawer-content">
					<div className="drawer-section">
						<p className="title">現在のユーザー</p>
						<p>
							ID: <strong>{userId}</strong>
						</p>
						<p>
							ユーザーネーム: <strong className={me?.isAdmin ? 'name-admin' : ''}>{me?.name ?? '取得中...'}</strong>
						</p>
						<button
							className="drawer-button"
							onClick={() => {
								setOpen(false)
								setProfile({ userId: userId!, edit: false })
							}}
						>
							プロフィールをみる
						</button>
						<button
							className="drawer-button"
							onClick={() => {
								setOpen(false)
								// パネルが閉じ終わってから、いま開いている画面の使い方を、もう一度、見せる
								setTimeout(replayTour, 400)
							}}
						>
							使い方を見る
						</button>
						{me?.isAdmin && (
							<button
								className="drawer-button"
								onClick={() => {
									setOpen(false)
									setListOpen(true)
								}}
							>
								ユーザー一覧
							</button>
						)}
						<button
							className="drawer-button logout"
							disabled={busy}
							onClick={async () => {
								setBusy(true)
								try {
									await logout()
								} finally {
									setBusy(false)
								}
							}}
						>
							ログアウト
						</button>
					</div>
				</div>
			</aside>
			{listOpen && <UserListModal onClose={() => setListOpen(false)} onOpenProfile={(id) => setProfile({ userId: id, edit: false })} />}
			{profile && <ProfileModal key={`${profile.userId}-${profile.edit}`} userId={profile.userId} startEdit={profile.edit} onClose={() => setProfile(null)} />}
		</>
	)
}
