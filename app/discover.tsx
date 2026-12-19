'use client'
import {useState} from 'react'
import {ArrowUpRight,Leaf} from 'lucide-react'
import {menu,options} from '../sprout/src/menu'
import {minimumStyle} from '@/lib/plate'
import {ingredientMatches} from '@/lib/assess'
import {kinds,type Kind} from '@/lib/health'
import type {Screen} from './ui'

type Dish={id:number,name:string,meal:Kind,diet:string,ingredients:string,allergens:string[],kcal:number,protein:number,carbs:number,fat:number}
export function Discover({d,open}:Screen){
 const [filter,setFilter]=useState('All')
 const {habit,avoid}=d.profile
 const exclusions=[...avoid]
 if(/dairy.free|lactose/i.test(habit))exclusions.push('Milk')
 if(/egg.free|eggless/i.test(habit))exclusions.push('Eggs')
 const dishes=(menu as Dish[]).filter(x=>x.id<12&&(filter==='All'||filter===x.meal)
  &&options['Eating style'].indexOf(x.diet)>=minimumStyle(habit)
  &&!ingredientMatches([x.ingredients,...x.allergens].join(', '),exclusions).length)
 return <section className="discover" aria-label="Sprout meals">
  <div className="row"><h2><Leaf/> Sprout picks</h2>
   <div className="chips">{['All',...kinds].map(k=><button key={k} className="chip" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k}</button>)}</div>
  </div>
  <div className="dishRail">{dishes.map(({id,name,meal,ingredients,kcal,protein,carbs,fat})=>
   <button key={id} className="dish" onClick={()=>open('add',{kind:meal,food:{
    id:'sprout-'+id,name,ingredients,measure:'serving',source:'Sprout estimate',facts:{kcal,protein,carbs,fat}
   }})}>
    <img src={'/sprout/'+id+'.jpg'} alt="" loading="lazy"/>
    <span><small>{meal} · {protein} g protein</small><b>{name}</b>{kcal} kcal</span><ArrowUpRight/>
   </button>)}
   {!dishes.length&&<p>No meals match this filter and your preferences.</p>}
  </div>
  <small>Choose a meal to review the serving and ingredients. Estimates only. Check allergens separately.</small>
 </section>
}
