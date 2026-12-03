import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import { useUser } from '../lib/users'

/** ヘッダー右の「アカウント情報」ボタンと、押すと右から出るパネル（他のサイトと同じ作り）。 */
export function AccountMenu() {
	const { userId, logout } = useAuth()
	const me = useUser(userId)
	const [open, setOpen] = useState(false)
	const [busy, setBusy] = useState(false)

	// Esc キーで閉じる
	useEffect(() => {
		if (!open) return
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
		document.addEventListener('keydown', onKey)
		return () => document.removeEventListener('keydown', onKey)
	}, [open])

	return (
		<>
			<button className="account-button" onClick={() => setOpen(true)}>
				アカウント情報
			</button>

			<div className={`drawer-overlay ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} />
			<aside className={`drawer ${open ? 'is-open' : ''}`} aria-hidden={!open} aria-label="アカウント設定">
				<div className="drawer-header">
					<p>アカウント設定</p>
					<button className="drawer-close-button" onClick={() => setOpen(false)} aria-label="閉じる">
						&times;
					</button>
				</div>
				<div className="drawer-content">
					<div className="drawer-section">
						<p className="title">現在のユーザー</p>
						<p>
							ID: <strong>{userId}</strong>
						</p>
						<p>
							ユーザーネーム: <strong>{me?.name ?? '取得中...'}</strong>
						</p>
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
		</>
	)
}
