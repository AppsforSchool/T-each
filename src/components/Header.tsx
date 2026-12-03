import { NavLink } from 'react-router-dom'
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
				<Logo />
				<nav className="nav">
					<NavLink to="/" end>
						ホーム
					</NavLink>
					<NavLink to="/boards">公開ホワイトボード</NavLink>
				</nav>
			</div>
			<div className="user-data">
				<AccountMenu />
			</div>
		</header>
		<CallBar />
		</div>
	)
}
