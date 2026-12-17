import {test,expect} from '@playwright/test'
test('two completed same-day sessions survive reload and athlete preview is read-only',async({page},info)=>{
 await page.goto('/');const phone=info.project.name==='phone'
 const nav=async(name:string)=>{if(phone&&['Settings','Results'].includes(name)){await page.locator('.bottomnav').getByRole('button',{name:'More'}).click();await page.locator('.sidebar').getByRole('button',{name,exact:true}).click()}else await page.locator(phone?'.bottomnav':'.sidebar nav').getByRole('button',{name,exact:true}).click()}
 await expect(page.getByRole('heading',{name:'Training overview'})).toBeVisible()
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await nav('Athletes')
 const names=Array.from({length:8},(_,i)=>'Test Runner '+(i+1))
 for(const name of names){await page.getByRole('button',{name:'Add athlete'}).click();await page.getByLabel('Athlete name').fill(name);await page.getByLabel('Primary disciplines').fill('Sprint');await page.getByRole('button',{name:'Save athlete'}).click()}
 await nav('Overview')
 for(const [j,distance] of [300,60].entries()){
 const people=names.slice(j*4,j*4+4),title='Test '+distance+' m session',reps=j?5:3
 await page.getByRole('button',{name:'New session'}).click()
 await page.getByLabel('Session name').fill(title)
 for(const name of people)await page.getByLabel(name,{exact:true}).check()
 await page.getByLabel('Exercise name').fill('Timed run')
 await page.getByLabel('Distance (m)',{exact:true}).fill(String(distance));await page.getByLabel('Repetitions',{exact:true}).fill(String(reps))
 await page.getByRole('button',{name:'Save session'}).click()
 await page.locator('.session-card').filter({hasText:title}).click()
 if(j===0){await page.getByText('Individual plan · '+people[0]).click();await page.getByLabel('Individual repetitions').fill('2');await page.getByRole('button',{name:'Apply individual plan'}).click()}
 for(const [i,name] of people.entries()){await page.getByLabel('Athlete in focus').selectOption({label:name});await page.getByLabel('Attendance').selectOption('Present')
 for(let r=1;r<=(i===0&&j===0?2:reps);r++){const cell=page.getByRole('textbox',{name:name+' rep '+r,exact:true});await cell.fill(j?'7.21':'40.12');await cell.blur()}}
 await page.getByRole('button',{name:'Review & complete'}).click();await page.getByRole('button',{name:'Complete session',exact:true}).click()
 await expect(page.locator('dialog .badge')).toHaveText('Completed')
 await page.getByRole('button',{name:'Close dialog'}).click()
 }
 await page.reload();await expect(page.locator('.session-card').filter({hasText:/Test (300|60) m session/}).filter({hasText:'Completed'})).toHaveCount(2)
 await nav('Athletes');await page.getByRole('button',{name:/Test Runner 1 Sprint/}).click();await expect(page.locator('tbody tr')).toHaveCount(2);await page.getByRole('button',{name:'Close dialog'}).click()
 await nav('Settings');await page.getByLabel('Preview athlete view').selectOption({label:names[0]});await expect(page.locator('.session-card')).toHaveCount(1);await page.locator('.session-card').click();await expect(page.getByRole('textbox',{name:names[0]+' rep 1',exact:true})).toHaveAttribute('readonly','');await expect(page.getByRole('button',{name:'Complete session'})).toHaveCount(0)
})
