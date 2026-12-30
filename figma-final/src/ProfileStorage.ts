/** JACKED's local-only onboarding profile. Android Auto Backup can restore app storage. */
export const PROFILE_KEY='jacked-profile-v1'
export const SETUP_KEY='jacked-onboarding-finished-v1'
export type FitnessGoal='gain'|'lose'|'strength'|'maintain'|'discipline'
export type Gender='male'|'female'|'prefer-not'
export type Profile={
 version:1; gender:Gender; age:number|null; heightCm:number; currentWeightKg:number;
 targetWeightKg:number|null; goal:FitnessGoal; updatedAt:string
}
export function getProfile():Profile|null{
 try {
  const raw=localStorage.getItem(PROFILE_KEY)
  if(!raw)return null
  const profile=JSON.parse(raw) as Profile
  if(profile.version!==1||!Number.isFinite(profile.heightCm)||!Number.isFinite(profile.currentWeightKg))return null
  return profile
 }catch{return null}
}
export function hasFinishedSetup():boolean {
 try{return !!localStorage.getItem(SETUP_KEY)||!!localStorage.getItem(PROFILE_KEY)}catch{return true}
}
export function finishSetup(profile?:Profile){
 if(profile)localStorage.setItem(PROFILE_KEY,JSON.stringify(profile))
 localStorage.setItem(SETUP_KEY,'1')
}
export const fitnessGoals:{value:FitnessGoal;title:string;detail:string}[]=[
 {value:'gain',title:'Gain muscle / weight',detail:'Build up consistently'},
 {value:'lose',title:'Lose weight',detail:'Track a healthy trend'},
 {value:'strength',title:'Get stronger',detail:'Progress with workouts'},
 {value:'maintain',title:'Maintain fitness',detail:'Stay consistent'},
 {value:'discipline',title:'Improve discipline',detail:'Build daily habits'}
]
