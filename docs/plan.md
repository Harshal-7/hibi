# Hibi: the plan

Approved on 30 December 2026. What is done and what is next is in [TASKS.md](../TASKS.md). Things that are built say so.

**Rule for every feature:** it fills itself in, or it takes under ten seconds to log.

## Round 1: your day (built)

- **Today:** a scene that moves as things get done, one main thing, one list for the whole day, quick add in plain words, closing the day, filling in past days.
- **To-dos:** Inbox, Today, Upcoming, Someday. Repeats, and unfinished ones carry over.
- **Habits:** your own pattern (days, or times a week), yes or no, a count, or minutes. Streaks with one free miss a week, and a month grid.
- **Calendar:** month, week and day, with filters. Repeating events. Birthdays with a week's heads-up.
- **Goals:** steps and a countdown, linked habits and to-dos, a word for the year.

## Under More (built)

Picked by the owner from a page of sketches.

- **Money:** the month as a river. What comes in, where it flows, and what is left for each day until the end of the month.
- **Vision board:** photos, words and drawings on a wall, each tied to a goal if you like.
- **Sleep:** a moon for every night. The longer you slept, the fuller it is.
- **Walk:** the walks of a habit, added up on the way around an island.
- **When did I last:** a plant for each thing you do once in a while. It hangs its head when it is time again.
- **The year in colours:** each closed day is a flower in the colour of its mood. The same for one habit.
- **Postcards:** the line you wrote when you closed a day comes back a month later, and after a year.

## Round 2: work and money

- **Applications.** Numbers from the owner's own tracker: sent, replied, interviews, and up to three follow-ups for today. `job-numbers` Built: Work, with the numbers sent by the tracker.
- **Interviews.** Date, company, prep sheet and a checklist. On the calendar too. `job-interviews` Built: Work.
- **Work log.** Save wins as they happen, ready for reviews. `job-worklog` Built: Wins, on Work.
- **Google Calendar.** Read only. Invites appear by themselves, through the calendar's secret address, which is typed into the app's settings and never into a chat. `link-gcal` Built: Settings, Connected.
- **Michi ticks itself.** Finishing the day's study in [Michi](https://github.com/Harshal-7/michi) ticks the habit here, through one small locked address. `link-michi` Built here. Michi has to send it.
- **Claude can add things.** "Add this to my planner" from a Claude Code chat. `link-claude` Built: `scripts/hibi-send.mjs`.
- **Log spending in two taps.** `money-log` Built: Money.
- **How long savings last,** in months. `money-runway` Built: Money, Savings.
- **Bills, subscriptions and renewals,** with a heads-up. `money-bills` Built: Money, Bills.
- **Monthly budget and saving targets.** `money-budget` Built: Money, Budget.
- **Reminders on phone and computer.** Web push. Vercel's free timer runs once a day and not at an exact minute, so exact times go through Upstash QStash. `link-reminders` Built: Settings, Reminders.

## Round 3: health, journal and the year

- **Workouts,** with a plan for the week. `health-workouts`
- **Sleep, weight and water,** typed in seconds. `health-body` Sleep is built.
- **Make your own tracker:** a name, a unit, a target. `health-own`
- **Journal:** every evening line and mood in one place, easy to search. `journal` Postcards shows all lines, without a search.
- **Weekly and monthly reset.** `resets`
- **The year as a road,** twelve stops. `year-road`
- **The year in colours,** one square a day. `year-colours` Built, with flowers.

Habits, water, sleep, weight, mood and own trackers share one engine: a thing with a type, a unit and a target.

## Round 4: posts, projects and lists

- **From idea to posted,** on one board and the calendar. `posts-board`
- **A card per project:** next step, what it waits on, links. `projects`
- **Books, anime, places, gift ideas.** `lists`
- **Wish list,** with a 7-day wait before buying. `wishlist`
- **Send from your phone:** share a link straight to the inbox or a list. `share`
- **Vision board,** inside Goals. `vision` Built, under More.
- **Bank statement upload.** `statement`
- **Search everything.** `search`

## Between rounds: design settings (built)

The same choices as on [design/today.html](../design/today.html), inside the app: picture, time of day, layout and letters, and the habits. A change shows at once and every device remembers it. `design-settings`

## Maybe one day

A focus timer, trips, meals without calorie counting, a view to share with one person.

From the page of sketches, not picked so far:

- **Rough day button:** one tap makes today small. Only the main thing and a tiny version of each habit stay.
- **72 little seasons:** the old Japanese calendar, where a season lasts five days, under the date.
- **Real weather in the picture:** when it rains outside, it rains there too.
- **How much fits in a day:** today's list next to what usually gets done.
- **What makes a good day:** moods compared with habits. Only counted, without AI.
- **Friends as plants:** a plant for each person to stay close to. A call or a dinner waters it.

## Always

- Locked with a passphrase. Works on phone and laptop. A tick made while the internet is away is sent later.
- One key hides private things when sharing the screen.
- A backup every week, and a download button.
- Free plans only.
