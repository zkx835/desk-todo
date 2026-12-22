import tempfile, unittest, json, threading, urllib.request, io
from pathlib import Path
from datetime import datetime
from unittest.mock import patch
import server as s
class Test(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.old=s.DB;s.DB=Path(self.tmp.name)/'test.db'
 def tearDown(self):s.DB=self.old;self.tmp.cleanup()
 def test_three_tasks(self):
  r=s.rule_parse('明天下午三点拿快递，今天晚上八点开始写高数作业，周五晚上之前交实验报告。',[])
  st=s.commit_actions(r['actions'],0);self.assertEqual(len(st['tasks']),3)
  self.assertEqual(st['tasks'][0]['title'],'拿快递');self.assertEqual(st['tasks'][1]['time_kind'],'start')
  self.assertIsNone(st['tasks'][2]['due']);self.assertTrue(st['tasks'][2]['question']);self.assertEqual(len(s.read_state()['tasks']),3)
 def test_dates(self):
  n=datetime(2026,11,4,10,tzinfo=s.TZ)
  self.assertEqual(s.parse_time('明天下午三点半拿快递',n)[0],'2026-11-05T15:30:00+08:00')
  self.assertEqual(s.parse_time('下周一上午九点开会',n)[0],'2026-11-09T09:00:00+08:00')
  for phrase in ['明天三点拿快递','明天下午拿快递','2月30日下午三点']:
   self.assertIsNone(s.parse_time(phrase,n)[0])
 def test_atomic_and_revision(self):
  a={'op':'add','title':'拿快递','time_kind':'event','due':None}
  with self.assertRaises(ValueError):s.commit_actions([a,{'op':'complete','id':'missing'}],0)
  self.assertEqual(s.read_state()['tasks'],[]);st=s.commit_actions([a],0)
  with self.assertRaises(ValueError):s.commit_actions([a],0)
  s.commit_actions([{'op':'complete','id':st['tasks'][0]['id']}],1)
  self.assertTrue(s.read_state()['tasks'][0]['done']);self.assertFalse(s.read_state()['undo'][0]['done'])
 def test_model_adapter(self):
  payload={'choices':[{'message':{'content':json.dumps({'reply':'已整理','actions':[{'op':'add','title':'交报告','details':'地点细节','time_kind':'deadline','due':'2026-11-06T20:00:00+08:00','question':''}]})}}]}
  with patch.object(s,'config',return_value={'api_key':'test','base_url':'https://example.test/v1','model':'test'}),patch.object(s.urllib.request,'urlopen',return_value=io.BytesIO(json.dumps(payload).encode())):
   r,mode=s.ai_parse('长话',[])
  self.assertEqual(mode,'ai');self.assertEqual(len(s.commit_actions(r['actions'],0)['tasks']),1)
 def test_offline_modify_refused(self):
  with self.assertRaises(ValueError):s.rule_parse('快递拿了',[])
 def test_http_flow(self):
  http=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler);threading.Thread(target=http.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(http.server_port)
  def post(path,data):
   req=urllib.request.Request(url+path,data=json.dumps(data).encode(),headers={'Content-Type':'application/json','Origin':url})
   with urllib.request.urlopen(req) as r:return json.load(r)
  try:
   with patch.object(s,'config',return_value={'api_key':'','base_url':'','model':''}):post('/api/chat',{'text':'明天下午三点拿快递'})
   with urllib.request.urlopen(url+'/api/state') as r:st=json.load(r)
   self.assertEqual(len(st['tasks']),1);post('/api/undo',{'revision':st['revision']});self.assertEqual(s.read_state()['tasks'],[])
   with urllib.request.urlopen(url+'/') as r:self.assertEqual(r.status,200)
  finally:http.shutdown();http.server_close()
if __name__=='__main__':unittest.main()
