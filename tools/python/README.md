# Python tooling

- `har_analyze.py`: lists the `ws` calls of a HAR export (names only by default).

```bash
python tools/python/har_analyze.py booking.har
```

Planned: contract tests that call the timetable endpoints and fail when the response shape
changes, and Playwright end-to-end checks of the helper on the official site.
