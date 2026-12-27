import { Component, type ReactNode } from 'react'
import { useT } from '../store'
export function Broken({ retry }: { retry?: () => void }) {
  const { t } = useT()
  return <div className="broken" role="alert"><p><b>{t('這一段沒有載入成功。', 'This part did not load.')}</b> {t('請檢查網路，再試一次。', 'Check your connection and try again.')}</p><button type="button" className="btn" onClick={retry ?? (() => location.reload())}>{t('重新載入', 'Reload')}</button></div>
}
/** 程式區塊或資料抓取失敗時顯示說明與重試，不讓整頁變白 */
export class Catch extends Component<{ children: ReactNode; fallback?: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? this.props.fallback === undefined ? <Broken /> : this.props.fallback : this.props.children }
}
