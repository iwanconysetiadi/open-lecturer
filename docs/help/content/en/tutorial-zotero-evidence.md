---
id: tutorial-zotero-evidence
order: 31
category: tutorials
route: /zotero
title: From Zotero to an evidence matrix
summary: Select papers, ask research questions, and turn indexed attachment text into a reviewable evidence matrix.
---

## What you need

- Zotero running on the same computer.
- At least two papers with attachments stored locally in Zotero.
- A project if you want the result to stay with your files.

If Compare says no readable text is available, the attachment is probably a scanned PDF or has no indexed text. Add a text-based PDF or run OCR in Zotero first.

## Steps

1. Open **References** and confirm the status tag says **Connected to Zotero**. If it does not, enable local communication in Zotero Settings → Advanced and reconnect.
2. In **Library**, search for the papers or open a collection.
3. Switch to **Compare** and select up to eight papers. The selection counter shows how many of the eight are chosen.
4. Write up to six research questions, one per line. Good questions are narrow: population, method, outcome, or reported effect.
5. Choose **Find evidence**. Compare searches the indexed attachment text and builds an evidence matrix.
6. Read each row before trusting it. The matrix shows the matching passage, the character offsets, and the attachment locator.
7. Choose **Ask Cita to extract** when you want the assistant to turn the quotes into a structured extraction. **Sync Cita answers** brings that extraction back beside the quotes.
8. Choose **Export CSV** to keep the matrix, or copy the evidence into the Review or Writing workspace.

## What to expect

- Compare returns quotes, not page numbers; citations use character offsets.
- A paper with no indexed text is skipped and called out in the result.
- **Refresh sources** re-reads the attachments; a changed attachment is marked stale so you can rerun the question.
- The matrix is evidence, not a finished synthesis. You still decide which claims the evidence supports.

## Checklist

- Two or more papers with local attachments.
- One question per line, no combined questions.
- Every row has a locator you can trace.
- The final synthesis names the source paper for each claim.

## If something goes wrong

- **No matching passage**: narrow the question or select a paper that discusses the topic directly.
- **No indexed text**: check the attachment in Zotero; scanned PDFs need OCR.
- **Stale source**: choose **Refresh sources** and run the question again.
- **Connection lost**: reopen Zotero, then reconnect in References.
