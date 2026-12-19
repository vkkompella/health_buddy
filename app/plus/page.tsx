import Buddy from '../buddy'
import {requireChatGPTUser} from '../chatgpt-auth'
export const dynamic='force-dynamic'
export default async function PlusPage(){
 await requireChatGPTUser('/plus')
 return <Buddy showPlus/>
}
