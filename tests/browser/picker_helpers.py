"""Drive the shared editor through its public controls."""
def choose(page, value, root="#date-body"):
    box = page.locator(root)
    day = value[:10]
    box.locator('[data-part=year]').fill(day[:4])
    box.locator('.picker-nav > select').select_option(day[5:7])
    box.locator(f'[data-day="{day}"]').click()
    if len(value) > 10:
        box.locator('[data-part=hour]').fill(value[11:13])
        box.locator('[data-part=minute]').fill(value[14:16])

def dock_time(page, value):
    page.locator('#dock-date').evaluate("b=>b.click()")
    choose(page, value)
    page.click('#date-apply')
