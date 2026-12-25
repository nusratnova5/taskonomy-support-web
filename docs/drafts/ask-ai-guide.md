# Draft: "Ask AI" guide

Not published. This is a draft for review. Nothing here is in `content/guides.md` or the database yet.

**Where it should go:** topic **Workspace**, right after "Menu, search and the Create button".
**How to publish:** a new guide cannot be added with `content:update`. Add it in the team editor (`/team/content`), or ask a developer to add it to `content/guides.md` and import it.

## Before publishing: things to confirm with the product team

Everything below was checked in the live app, or comes from the public "What's new" notes, **except** the lines marked `[CONFIRM]`.

1. ~~Plan~~ Confirmed: Ask AI is on **all plans**.
2. **What it can do:** confirmed so far: it can create things such as task folders, and log time. The "What's new" note says it can "create and update" projects and tasks. Which things exactly? (tasks, folders, time entries, projects, comments, leave...)
3. **Who can use it:** Settings > AI has "who can use the assistant". Is it everyone by default, or admins only?
4. **Limits:** what happens when the monthly limit is reached? What does the person see?
5. **Provider:** is it normal for a workspace to have no AI provider connected? What does Ask AI show then?
6. **Data:** does it send workspace data to the AI company? (Customers will ask. Link to the privacy policy if there is a clear answer.)
7. **Screenshot:** needs a clean workspace. The panel shows the workspace name and the model name. Hide the model name.
8. **Panel buttons:** confirm what **Past conversations** and **New conversation** do, exactly as written below.

---

## The guide (paste from here)

### Ask AI

<!-- id: ask-ai -->

Ask questions about your work in plain words, and get answers from your own projects, tasks and time. It can also do small jobs for you, such as logging time.

**Plan:** All plans. **Who can do this:** `[CONFIRM: everyone except guests?]`

![The Ask AI panel, with the suggested questions and a box to type in](/guides/ask-ai-panel.webp)

#### Open Ask AI

1. Select the sparkle button next to the search box at the top, or press **⌘J** on a Mac or **Ctrl+J** on Windows.
2. The **Ask AI** panel opens on the right. Press the same keys, or select **Close**, to hide it.

#### Ask a question

1. Type your question in the box at the bottom, or pick one of the suggestions:
   - **What is on my plate today?**
   - **How much time did I track this week?**
   - **What is overdue for me?**
   - **Log 1 hour on…**
2. Select **Send**.

Write names the way you say them. Ask AI finds the project, task or person even if you make a small typing mistake. If more than one fits, it asks which one you mean.

#### Let it do a small job

Ask AI can also change things for you. For example, you can ask it to log time on a task, or to create a new folder for tasks in a project. `[CONFIRM: list everything it can do]` Before it changes anything, it asks you first. Read what it plans to do, then say yes or no.

#### What it can see

- Ask AI sees only what you can see. It cannot open a page or a project that you cannot open yourself.
- It does what you are allowed to do, and nothing more. A guest cannot use it to change tasks, for example.

#### Keep your conversations

- Select **New conversation** to start fresh on a different topic.
- Select **Past conversations** to go back to an earlier one. `[CONFIRM: how long they are kept, and who can see them]`

#### Good to know

- Ask AI answers questions about your workspace. If you ask about something else, it says it cannot help with that.
- Check important answers, such as hours and dates, before you act on them. Like any AI tool, it can be wrong.
- Your workspace connects its own AI provider. This is set up by an owner or admin. See below.

#### Set it up (owners and admins)

**Who can do this:** owners and admins.

Open **Settings > AI** to connect your AI provider, choose who can use the assistant, and set a monthly limit. `[CONFIRM: how to get and enter the provider key, and what the limit counts]`

#### If something goes wrong

| Problem | What to do |
| --- | --- |
| You do not see the sparkle button | An owner or admin may have turned Ask AI off for you. Ask an owner or admin of your workspace. `[CONFIRM]` |
| It does not answer | Ask an owner or admin to check **Settings > AI**. `[CONFIRM: the provider may be missing or the monthly limit reached]` |
| It gives the wrong project or task | Write the full name, or choose from the list when it asks which one you mean. |
| It says it cannot help | Ask AI only answers questions about your workspace. Try rewording the question about your projects, tasks or time. |

---

## Optional: two FAQs to add

**What is Ask AI?**
Ask AI is a chat panel inside Taskonomy. You type a question in plain words, such as "What is overdue for me?", and it answers from your own projects, tasks and time. Press **⌘J** (Mac) or **Ctrl+J** (Windows) to open it. It sees only what you can see, and it asks before it changes anything.

**Does Ask AI see my private data?** `[CONFIRM before publishing]`
It sees only what you can already see in Taskonomy, and nothing more. `[CONFIRM: what is sent to the AI provider, and how the provider keeps it]`

## Also update (small)

- **Keyboard shortcuts table** in "Menu, search and the Create button": change `Ask AI` to `Open Ask AI` and link to this guide.
- **Workspace settings table**: the `AI` row can link to this guide.
- **Related guides:** add `workspace/ask-ai` to `src/lib/content/see-also.ts` after publishing.
