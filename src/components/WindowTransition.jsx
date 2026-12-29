import { Component, createRef } from 'react'
import './WindowTransition.css'

function capturePage(page) {
  const snapshot = page.cloneNode(true)
  snapshot.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'))
  snapshot.style.top = `${page.getBoundingClientRect().top}px`
  return snapshot
}

export default class WindowTransition extends Component {
  page = createRef()
  stage = createRef()

  getSnapshotBeforeUpdate(previous) {
    if (previous.path === this.props.path || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return null
    }

    return capturePage(this.page.current)
  }

  componentDidUpdate(previous, _state, outgoing) {
    if (previous.path === this.props.path) return

    const stage = this.stage.current
    stage.replaceChildren()
    window.scrollTo({ top: 0, behavior: 'instant' })
    this.page.current.focus({ preventScroll: true })
    if (!outgoing) return

    // On the way back, the destination closes over the outgoing page.
    const closing = this.props.depth < previous.depth
    stage.classList.toggle('is-closing', closing)
    const left = document.createElement('div')
    left.className = 'window-panel'
    left.append(closing ? capturePage(this.page.current) : outgoing)
    const right = left.cloneNode(true)
    if (closing) stage.append(outgoing)
    stage.append(left, right)

    // Only clear this transition if a newer navigation hasn't replaced it.
    const animations = left.getAnimations().map(animation => animation.finished)
    Promise.allSettled(animations).then(() => {
      if (left.parentNode === stage) stage.replaceChildren()
    })
  }

  render() {
    return (
      <>
        <div className="route-page" ref={this.page} tabIndex={-1}>
          {this.props.children}
        </div>
        <div
          className="window-stage"
          ref={this.stage}
          aria-hidden="true"
          inert
        />
      </>
    )
  }
}
