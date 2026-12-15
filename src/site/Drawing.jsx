import { memo } from 'react'

// Renders one of the static drawings or icons from drawings.js. Those strings are authored
// markup built only from constants in that file, never from user input or the network.
// `contents` makes the wrapper disappear from layout, so the SVG sits directly in its parent.
// Memoized so a re-render (scrolling, hovering a note) never re-inserts the SVG and restarts its animation.
function Drawing({ svg, className, id, contents = false }) {
  return (
    <div className={className} id={id} style={contents ? { display: 'contents' } : undefined}
      dangerouslySetInnerHTML={{ __html: svg }} />
  )
}

export default memo(Drawing)
