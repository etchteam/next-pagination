import React from 'react'
import Pagination from '.'
import { getSizes } from './lib/sizes'
import { stringifyQuery } from './lib/stringify-query'
import assert from 'assert'

const mockRouter = {
  pathname: '/posts',
  query: { page: '2' },
  push: jest.fn()
}

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useState: () => [true, jest.fn()],
    useEffect: () => undefined
  }
})

jest.mock('next/router', () => ({
  useRouter: () => mockRouter
}))

function collectElements(
  node: React.ReactNode,
  predicate: (el: React.ReactElement) => boolean,
  found: React.ReactElement[] = []
): React.ReactElement[] {
  if (!node) return found
  if (Array.isArray(node)) {
    node.forEach((child) => collectElements(child, predicate, found))
    return found
  }
  if (React.isValidElement(node)) {
    if (predicate(node)) {
      found.push(node)
    }
    const props = node.props as { children?: React.ReactNode }
    if (props && props.children) {
      collectElements(props.children, predicate, found)
    }
  }
  return found
}

describe('Pagination', () => {
  it('is truthy', () => {
    expect(Pagination).toBeTruthy()
  })

  it('passes static object linkProps to Next.js links', () => {
    const tree = Pagination({
      total: 60,
      linkProps: { as: '/custom-route', scroll: false }
    })

    const nextLinks = collectElements(tree, (el) =>
      Boolean((el.props as Record<string, unknown>).passHref)
    )

    expect(nextLinks.length).toBe(4)
    nextLinks.forEach((linkEl) => {
      const props = linkEl.props as Record<string, unknown>
      expect(props.as).toBe('/custom-route')
      expect(props.scroll).toBe(false)
    })
  })

  it('passes target page number when linkProps is a function', () => {
    const tree = Pagination({
      total: 60,
      linkProps: (page: number) => ({
        as: `/page/${page}/`,
        'data-page': page
      })
    })

    const nextLinks = collectElements(tree, (el) =>
      Boolean((el.props as Record<string, unknown>).passHref)
    )

    // Current page is 2 of 3 -> Previous (1), Page 1 (1), Page 3 (3), Next (3)
    expect(
      nextLinks.map((el) => {
        const props = el.props as Record<string, unknown>
        return { as: props.as, page: props['data-page'] }
      })
    ).toEqual([
      { as: '/page/1/', page: 1 },
      { as: '/page/1/', page: 1 },
      { as: '/page/3/', page: 3 },
      { as: '/page/3/', page: 3 }
    ])
  })
})

// NOTE: [20,40,60,80,100] <= default sizes
describe('Custom Sizes', () => {
  it('should return an array', () => {
    // second argument is the default value
    assert.deepStrictEqual(getSizes(), [20, 40, 60, 80, 100])
    assert.deepStrictEqual(getSizes([10, 20, 10]), [10, 20])
  })
  it('should return default sizes', () => {
    // will return defaults
    assert.deepStrictEqual(getSizes([]), [20, 40, 60, 80, 100])
    assert.deepStrictEqual(
      getSizes(['', 10, 20] as unknown[] as number[]),
      [20, 40, 60, 80, 100]
    )
    assert.deepStrictEqual(
      getSizes([{}, {}] as unknown[] as number[]),
      [20, 40, 60, 80, 100]
    )
  })
})

describe('Stringify Query', () => {
  it('should join keys and values', () => {
    assert.strictEqual(stringifyQuery({ q: 'a b', page: 2 }), 'q=a+b&page=2')
  })
  it('should repeat the key for array values', () => {
    assert.strictEqual(
      stringifyQuery({ tag: ['a', 'b'], page: 1 }),
      'tag=a&tag=b&page=1'
    )
  })
})
