import './loading.css'

/**
 * 読み込み中に、画面全体に出すオーバーレイ（問題投稿サイトの #loading-overlay と同じ見た目）。
 * 読み込みが終わったら、表示をやめる（{loading && <LoadingOverlay />}）。細い棒は、読み込みの進みの目安。
 */
export function LoadingOverlay({ text = '読み込んでいます｡' }: { text?: string }) {
	return (
		<div className="loading-overlay" role="status" aria-live="polite">
			<h1>loading...</h1>
			<p>{text}</p>
			<div className="loading-progress-bar">
				<div className="loading-progress-bar-fill" />
			</div>
		</div>
	)
}
