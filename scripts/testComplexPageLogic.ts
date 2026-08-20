/**
 * Test moteur Page Logic — cas complexe :
 * plusieurs pages, plusieurs branches SI, condition simple + groupe ET/OU.
 *
 * Lancer : npx tsx scripts/testComplexPageLogic.ts
 */
import { resolveNextPageId } from '../src/forms/logicEvaluate'
import type { LogicRule } from '../src/components/builder/logic/types'
import type { VisibilityGroup } from '../src/forms/visibilityLogic'

const pages = [
  { id: 'cover' },
  { id: 'question' },
  { id: 'q2' },
  { id: 'merci-vip' },
  { id: 'merci-email' },
  { id: 'merci' },
]

/** Cover : email URL = ilyaas@gmail.com → Merci Email, sinon Question */
const coverEmailLogic: VisibilityGroup = {
  id: 'g-cover',
  type: 'group',
  join: 'and',
  children: [
    {
      id: 'c-email',
      type: 'condition',
      refKind: 'url',
      refId: 'email',
      operator: 'equals',
      value: 'ilyaas@gmail.com',
    },
  ],
}

/**
 * Question SI #1 → Merci VIP
 * Nom = vip
 * ET groupe (OU) : Email contient @  OU  Email n'est pas vide
 * (= vip + email utilisable)
 */
const vipLogic: VisibilityGroup = {
  id: 'g-vip-root',
  type: 'group',
  join: 'and',
  children: [
    {
      id: 'c-nom-vip',
      type: 'condition',
      refKind: 'field',
      refId: 'nom',
      operator: 'equals',
      value: 'vip',
    },
    {
      id: 'g-email-or',
      type: 'group',
      join: 'or',
      children: [
        {
          id: 'c-email-at',
          type: 'condition',
          refKind: 'field',
          refId: 'email',
          operator: 'contains',
          value: '@',
        },
        {
          id: 'c-email-filled',
          type: 'condition',
          refKind: 'field',
          refId: 'email',
          operator: 'is_not_empty',
          value: '',
        },
      ],
    },
  ],
}

/** Question SI #2 → Merci Email : Nom = partenaires */
const partenairesLogic: VisibilityGroup = {
  id: 'g-part',
  type: 'group',
  join: 'and',
  children: [
    {
      id: 'c-part',
      type: 'condition',
      refKind: 'field',
      refId: 'nom',
      operator: 'equals',
      value: 'partenaires',
    },
  ],
}

const rules: LogicRule[] = [
  {
    id: 'cover-email',
    sourcePageId: 'cover',
    targetPageId: 'merci-email',
    conditions: [],
    logic: coverEmailLogic,
  },
  {
    id: 'cover-default',
    sourcePageId: 'cover',
    targetPageId: 'question',
    conditions: [],
    isDefault: true,
  },
  {
    id: 'q-vip',
    sourcePageId: 'question',
    targetPageId: 'merci-vip',
    conditions: [],
    logic: vipLogic,
  },
  {
    id: 'q-part',
    sourcePageId: 'question',
    targetPageId: 'merci-email',
    conditions: [],
    logic: partenairesLogic,
  },
  {
    id: 'q-default',
    sourcePageId: 'question',
    targetPageId: 'q2',
    conditions: [],
    isDefault: true,
  },
  {
    id: 'q2-default',
    sourcePageId: 'q2',
    targetPageId: 'merci',
    conditions: [],
    isDefault: true,
  },
]

type Case = {
  name: string
  from: string
  answers: Record<string, string>
  urlParams?: Record<string, string>
  expect: string
}

const cases: Case[] = [
  {
    name: 'Cover email → Merci Email',
    from: 'cover',
    answers: {},
    urlParams: { email: 'ilyaas@gmail.com' },
    expect: 'merci-email',
  },
  {
    name: 'Cover sans email → Question',
    from: 'cover',
    answers: {},
    urlParams: {},
    expect: 'question',
  },
  {
    name: 'VIP + email avec @ → Merci VIP (simple ET groupe OU)',
    from: 'question',
    answers: { nom: 'vip', email: 'a@b.com' },
    expect: 'merci-vip',
  },
  {
    name: 'VIP + email vide → DEFAULT Q2 (groupe échoue)',
    from: 'question',
    answers: { nom: 'vip', email: '' },
    expect: 'q2',
  },
  {
    name: 'Partenaires → Merci Email (2e branche SI)',
    from: 'question',
    answers: { nom: 'partenaires', email: '' },
    expect: 'merci-email',
  },
  {
    name: 'Client standard → Q2 puis Merci',
    from: 'question',
    answers: { nom: 'client', email: 'x@y.com' },
    expect: 'q2',
  },
  {
    name: 'Q2 → Merci',
    from: 'q2',
    answers: { nom: 'client' },
    expect: 'merci',
  },
]

let failed = 0
for (const c of cases) {
  const got = resolveNextPageId(c.from, pages, rules, {
    answers: c.answers,
    urlParams: c.urlParams ?? {},
  })
  const ok = got === c.expect
  if (!ok) failed += 1
  console.log(`${ok ? '✅' : '❌'} ${c.name}`)
  console.log(`   attendu=${c.expect}  obtenu=${got}`)
}

console.log('')
if (failed === 0) {
  console.log(`OK — ${cases.length}/${cases.length} cas complexes passent.`)
  process.exit(0)
}
console.log(`FAIL — ${failed}/${cases.length} cas en échec.`)
process.exit(1)
