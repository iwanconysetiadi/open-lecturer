
cat-config:
	@base64 -D -i ~/.open-lecturer-config-dev/open-lecturer-config.txt | python3 -c 'import sys, urllib.parse; print(urllib.parse.unquote(sys.stdin.read()))' | pbcopy
