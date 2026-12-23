import {test,expect} from 'vitest'
import {ensure,persistence} from './math'
test('reject incomplete and invalid configs',()=>{expect(()=>ensure({})).toThrow();expect(()=>ensure({gust:-1})).toThrow()})
test('persistence counts unique cells without future leakage',()=>{
 const r=persistence([['2026-12-01',12,5],['2026-12-02',12.2,5],['2026-12-02',12.1,5],['2026-12-03',4,6]],'2026-12-02')
 expect([r.hit,r.miss,r.falseAlarm]).toEqual([1,0,0])
})
