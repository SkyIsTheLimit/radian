import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { Home } from './routes/index'

test('home page renders Hello world', () => {
  const html = renderToStaticMarkup(createElement(Home))

  expect(html).toContain('Hello world')
})
