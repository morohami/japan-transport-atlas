import { Component, type ReactNode } from 'react';
/** 画面の部品を読めなかったとき（電波が切れた、開いたあいだに新しい版が出た）に、真っ白にせず読み直せるようにする */
export class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="view-wait" role="alert">画面を読み込めなかった<button onClick={() => location.reload()}>もう一度読む</button></div> : this.props.children; }
}
