import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect } from 'react'
import { useAuth } from '../auth'
import { db } from '../firebase'

/**
 * T-eachを開いたときに、users_random/{自分} の teachLastOpenedAt を、現在時刻にする（ユーザー一覧の「最終確認」に出る）。
 * 問題投稿サイトなどの lastOpenedAt とは別の項目なので、T-eachを開いても、他のサイトの最終確認は、変わらない。
 * ログインのたびに1回だけ書く。失敗しても、T-eachの利用には影響させない。
 */
export function useRecordTeachOpened() {
	const { userId } = useAuth()
	useEffect(() => {
		if (!userId) return
		setDoc(doc(db, 'users_random', userId), { teachLastOpenedAt: serverTimestamp() }, { merge: true }).catch((e) =>
			console.warn('teachLastOpenedAt を記録できませんでした', e)
		)
	}, [userId])
}
