import assert from 'node:assert/strict'
import {matches,eligible,recommend,shopping} from '../lib/plate'

assert.equal(matches('daal rice')[0],'Dal chawal')
assert.equal(matches('chapathi sabji')[0],'Roti sabzi')
const all=eligible(0,[],'Balanced')
const dal=recommend('Dal chawal',all,15)
assert.equal(dal[0].name,'Soya chunks')
assert.ok(dal.every(d=>d.cost<=15))
assert.ok(eligible(0,[],'Vegetarian').every(d=>['Vegetarian','Vegan'].includes(d.style)))
assert.ok(eligible(0,['Soy'],'Vegan').every(d=>d.style==='Vegan'&&!d.allergens.includes('Soy')))
assert.equal(eligible(3,['Soy','chana','moong'],'').length,0)
assert.ok(eligible(0,['Milk','Eggs'],'').every(d=>!d.allergens.some(x=>['Milk','Eggs'].includes(x))))
assert.deepEqual(shopping([{meal:'Rice',idea:dal[0],count:2},{meal:'Dal chawal',idea:dal[0],count:3}]),{cost:50,lines:['Soya chunks · 125 g dry']})
console.log('Plate checks passed')
