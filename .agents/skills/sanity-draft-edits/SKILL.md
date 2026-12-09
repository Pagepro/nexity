---
name: sanity-draft-edits
description: Build a new page from the blocks a Sanity site already has, or change many documents at once (titles, meta descriptions, facts, links), through the Sanity MCP server and without code or Git. Every change is shown as a plan first, written only after the person approves it, and saved as a draft that a person publishes in the Studio; the skill never publishes, unpublishes or deletes. Sanity only. Use when a marketer asks to "build a page from our existing sections", "make a landing page for X", "add a meta description to every post that lacks one", "update this number everywhere", or any other content change on a Sanity site that should not wait for a developer.
---

# Sanity draft edits

Flow: **read → plan → the person approves → write drafts → check → the person looks at the
preview and publishes.** You work through the Sanity MCP server (`get_schema`,
`query_documents`, `create_documents`, `patch_documents`, `documents_validate`). You never
touch code or Git, and you never publish.

## Before you start

- The Sanity MCP server (`https://mcp.sanity.io`) must be connected and the person signed in.
  If its tools are missing, say so and stop; `marketing-setup` or a developer connects it.
- Ask for the project and the dataset if you were not given them. Do not guess between
  datasets: one may be the live site.
- `get_schema` must return the schema. If it returns nothing, stop and tell the person to ask
  a developer to run `sanity schema deploy`. Do not write from memory of what the fields
  probably are.

## Hard rules

1. **Never call `publish_documents`, `unpublish_documents`, `discard_drafts` or any delete.**
   Publishing is a step the person does in the Studio. If the person asks you to publish,
   say that this skill stops at drafts and tell them where the Publish button is.
2. **Use only block types the schema has.** If the request needs a block that does not exist,
   stop and say so. A new block is a developer's job.
3. **Use only facts that are already published on the site, or that the person gave you.**
   Never fill a gap with a plausible sentence of your own about the product, a competitor or
   an alternative.
4. **New pages get `noIndex: true`** until the person says otherwise.
5. **Write nothing before the person says yes to the plan.**
6. **Never write to a document type that has `liveEdit` on.** Such a type has no drafts:
   `create_documents` and `patch_documents` save straight to the published document, and
   the site changes at once. Stop and tell the person that this type goes live without a
   draft, so the change is one for the Studio or a developer. **If you cannot confirm that
   the type saves drafts, do not write.** Not knowing counts as `liveEdit` on.

## Step 1: read

- `get_schema` with `type` set, for the document type you will write, for every block
  type you plan to use, and for the object types they nest (rich text, buttons, images,
  metadata). Without `type` the tool returns names only. You need every field, which ones are required, and the field
  descriptions. Descriptions carry rules the field list does not, for example a field that
  changes how a block is drawn.
- In the same answer, look at the document type itself for `liveEdit`. If it is `true`,
  rule 6 applies: stop here. The type is confirmed to save drafts only when you have read
  the whole answer for the document type, top-level properties included, and `liveEdit` is
  absent or `false`. If the answer is cut short, is missing those properties, or leaves you
  unsure for any other reason, ask once more. Still unsure: do not write. Tell the person
  you could not confirm that this type saves drafts and that a developer can check the
  type's definition for `liveEdit`.
- Query one published document of the same type and, for each block you will use, one
  published page that already uses it. Copy their shape: field names, nesting, the `_type`
  of array items, the slug format.
- Read the published pages the facts will come from. Published only: query with
  `perspective: "published"`, because the default returns drafts next to published
  documents. An open draft of the same page may say something else, so tell the person when
  one exists.
- For a bulk change, also list every target that already has a draft
  (`_id in path("drafts.**")`). Leave those out. Patching them would mix your change into
  someone's unfinished work.

## Step 2: stop and ask when something is missing

Stop before the plan, and ask, in each of these cases. Do not pick an answer yourself.

- **The brief needs facts the site does not have.** Example: a "product vs spreadsheets" page
  when no published page says anything about spreadsheets. List what is missing and ask the
  person to supply it. Do not write that part yourself and do not quietly change the subject
  of the block.
- **Two published pages state the same fact differently**, or one page contradicts itself
  (a price, a seat limit, a trial length, a setup time). Show both versions with their pages
  and ask which one holds. Suggest fixing the wrong page too. If the new page does not need
  that fact, report the conflict and leave the fact out; no answer is needed.
- **The brief leaves a size open.** Propose a number with your other questions: how many
  rows, questions, stats, buttons. If this is the only open point, skip the stop and put the
  numbers in the plan.

## Step 3: the plan

Show the person, in plain language:

- **New page:** both titles when the document has two (an internal name and the public
  heading: read each field's description and say what goes where), the address, and the
  blocks in order with the content of each. For every fact, the page it comes from. Mark
  every sentence you wrote yourself.
- **Images:** list every image field of the blocks you use. For each, propose one of two
  things: reuse a named image from a named published page, or leave it empty. Do not attach
  an image the person has not seen in the plan. If a layout is built around its images, say
  that it may look bare without them.
- **Block headings:** when the brief gives no tagline or heading for a block, propose one of
  two things for each: copy a named heading from a published page, or leave it empty. Say
  which.
- **Quoted text that carries an overruled fact:** when a passage you copy word for word
  contains a fact the person has ruled out, show the passage and the sentence in question,
  and let the person choose: keep it, drop that sentence, or drop the passage. Do not cut
  quoted text on your own.
- **Buttons:** say where each one links. Copied buttons keep their links; point out a link
  that is a placeholder.
- **Fields that change the layout** (a layout, a variant, a "featured" flag): leave them
  unset, or copy the published example, and say which you did. Set one differently only when
  the person asked or its description says what it does.
- **Bulk change:** a table with one row per document: title, current value, new value. Then
  the documents you left out and why.

Then stop and wait for a clear yes.

## Step 4: write drafts

- **New page:** one `create_documents` call. Give every array item a unique `_key`. The
  `_id` that comes back must start with `drafts.`. This is an alarm, not a safeguard: by
  the time you see the ID the document is saved, so it never replaces the check in Step 1.
  If the ID does not start with `drafts.`, the page is already published: stop, write
  nothing more, and tell the person right away with the document's ID so they can
  unpublish it in the Studio.
- **Bulk change:** `patch_documents` with the published IDs, at most 25 documents per call,
  and `ifRevisionId` set to the `_rev` you read in Step 1. Change only the fields in the
  plan. The server writes a draft and leaves the published document as it is.

## Step 5: check

- Run `documents_validate` on every draft you wrote. Fix what it reports in your own change.
  If it reports a problem that was there before you, report it and leave it alone.
- Query again. For a bulk change, confirm that each published document still has its old
  `_rev` and each draft has the new value.
- Validation does not run the project's custom rules and does not see how a page is drawn.
  Say so.

## Step 6: hand over

Give the person:

- The list of drafts with their titles.
- A request to open each new page in the Studio preview and look at every block before
  publishing. For a bulk change, to spot-check a few documents.
- What you could not verify, and anything wrong you noticed on the site while reading
  (contradicting facts, a block the schema no longer has).

Do not call a page finished until the person has seen the preview.

## A safer setup

The rules above are instructions, and instructions can be skipped. Two settings make them
hold even then. Mention them once, at the end of the first run:

- In Sanity, give the marketer the **Contributor** role: it can write drafts and cannot
  publish or change published documents.
- In Claude, the owner of the organization can set the Sanity connector's
  `publish_documents` tool to blocked for everyone.
