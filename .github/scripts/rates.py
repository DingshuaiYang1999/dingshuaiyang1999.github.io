import re,json,datetime,zoneinfo,urllib.request,pathlib
path=pathlib.Path('ledger/rates.json')
history=json.loads(path.read_text()) if path.exists() else {}
day=datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Berlin")).date().isoformat()
if day in history: quit()
import subprocess
html=subprocess.check_output(['curl','-fsS','--retry','2','--max-time','25','https://www.boc.cn/sourcedb/whpj/']).decode()
quotes={}
for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',html,re.S):
    cells=[s.strip() for s in re.findall(r'<td\b[^>]*>(.*?)</td>',row,re.S)]
    code={'欧元':'EUR','英镑':'GBP','美元':'USD'}.get(cells[0] if cells else '')
    if code and code not in quotes:
        price=round(float(cells[3])*100)
        if not 10000<price<300000: raise ValueError('Unexpected rate')
        quotes[code]=price
        quotes[code+'At']=datetime.datetime.strptime(cells[6],'%Y/%m/%d %H:%M:%S').isoformat()
if len(quotes)!=6: raise ValueError('Missing BOC quotes')
history[day]=quotes
path.write_text(json.dumps(dict(sorted(history.items())[-100:]),indent=2)+'\n')
