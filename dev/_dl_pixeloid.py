# -*- coding: utf-8 -*-
import urllib.request, re
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()
t = get("https://raw.githubusercontent.com/Perkelo/ttf-pixeloid/master/PKGBUILD").decode("utf-8","replace")
print(t[:900])
