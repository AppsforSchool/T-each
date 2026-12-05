import { Link } from 'react-router-dom'
import { AccountMenu } from './AccountDrawer'
import { CallBar } from './CallOverlay'

export function Logo() {
	return (
		<span className="logo">
			T-<span className="logo-each">each</span>
		</span>
	)
}

export function Header() {
	return (
		<div className="app-top">
		<header className="app-header">
			<div className="title-area">
				{/* ロゴを押すと、ホームに戻る */}
				<Link to="/" className="logo-link" aria-label="ホームに戻る">
					<Logo />
				</Link>
			</div>
			<div className="user-data">
				<AccountMenu />
			</div>
		</header>
		<CallBar />
		</div>
	)
}
