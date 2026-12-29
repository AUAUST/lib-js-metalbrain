---
"@auaust/metalbrain": patch
---

- Add `metalbrain scratch create --from <directory>`, filling the copy with the files Git tracks or would track, cloned copy-on-write where the volume allows it
- Change `metalbrain scratch create` to refuse a volume with less than 10 GB free
