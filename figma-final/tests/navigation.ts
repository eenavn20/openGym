import type {Page} from '@playwright/test'

/** The compact home bar shows daily tools; every feature remains reachable from More. */
export async function openSection(page:Page,label:string) {
  await page.getByRole('button',{name:'Open menu'}).click()
  await page.getByRole('dialog',{name:'All JACKED sections'})
    .getByRole('button',{name:label,exact:true}).click()
}
