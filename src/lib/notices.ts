import { useEffect } from 'react'
import { LIMITS } from '../../shared/limits'
import type { NoticeListResult } from '../../shared/types'
import { apiFetch } from '../api'
import { useAuth } from '../auth'
import { AppDialog } from './appDialog'
import { reloadLatest } from './reload'

// ★ 管理者からのお知らせを、アラート（AppDialog）で出す。各お知らせは、一度だけ。
//   「見た」記録は、Worker（teach_notice_seen/{自分}）に、「ここまで見た」という日時で持つ。
//   アラートを閉じたあとに記録するので、閉じる前に画面を閉じた場合は、次に開いたときに、もう一度出る。
//   管理者が「他のアカウントとして閲覧」している間は、api.ts が通信を止めるので、何も出ず、何も記録されない。

let running = false

async function checkNotices(): Promise<void> {
	if (running) return
	running = true
	try {
		const r = await apiFetch<NoticeListResult>('/api/notices', { method: 'POST' })
		const unseen = r.items
			.filter((n) => !r.seenAt || n.createdAt > r.seenAt)
			.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)) // 古い順に出す
			.slice(-LIMITS.noticeAlertMax) // 多いときは、新しい方だけ（古い分は、履歴で見られる）
		for (const n of unseen) {
			// 「最新バージョンに更新」ボタンつきのお知らせは、確認の形（更新する／閉じる）で出す
			const update = n.updateButton ? await AppDialog.confirm(n.text, { title: n.title || 'お知らせ', okText: '最新バージョンに更新', cancelText: '閉じる' }) : false
			if (!n.updateButton) await AppDialog.alert(n.text, { title: n.title || 'お知らせ', okText: '閉じる' })
			// 「見た」の記録は、更新（開き直し）の前に済ませる
			await apiFetch('/api/notices/seen', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ upTo: n.createdAt }),
			}).catch(() => {})
			if (update) return void (await reloadLatest())
		}
	} catch {
		// 通信できないときは、黙って、次の機会に回す（T-eachの利用には、影響させない）
	} finally {
		running = false
	}
}

/** ログイン中、お知らせを確認する（開いたとき・画面に戻ったとき・開いたままのときは数分おき） */
export function useNoticeAlerts() {
	const { userId } = useAuth()
	useEffect(() => {
		if (!userId) return
		void checkNotices()
		const onVisible = () => document.visibilityState === 'visible' && void checkNotices()
		document.addEventListener('visibilitychange', onVisible)
		const timer = window.setInterval(() => document.visibilityState === 'visible' && void checkNotices(), LIMITS.noticeCheckIntervalMs)
		return () => {
			document.removeEventListener('visibilitychange', onVisible)
			window.clearInterval(timer)
		}
	}, [userId])
}
