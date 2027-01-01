"""Offline fixture tests. The sample values are not published or used as real readings."""
import datetime as dt, unittest, json
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch
import refresh_economy as econ
import refresh_policy as policy
import refresh_news as news

class Feeds(unittest.TestCase):
    def test_treasury(self):
        text='<feed xmlns:d="urn:data" xmlns:m="urn:meta"><m:properties><d:NEW_DATE>2026-12-30T00:00:00</d:NEW_DATE><d:BC_2YEAR>3.80</d:BC_2YEAR><d:BC_10YEAR>4.20</d:BC_10YEAR></m:properties><m:properties><d:NEW_DATE>2026-12-31T00:00:00</d:NEW_DATE><d:BC_2YEAR>3.82</d:BC_2YEAR><d:BC_10YEAR>4.24</d:BC_10YEAR></m:properties></feed>'
        day=dt.date(2026,12,31)
        self.assertEqual(econ.treasury_history(text,day)['2026-12-31'],(3.82,4.24))
        obj={'series':{}}
        with patch.object(econ,'retrieve',return_value=text):
            econ.treasury_fallback(obj,day,dt.datetime(2026,12,31,tzinfo=dt.timezone.utc))
        self.assertEqual(obj['series']['T10Y2Y'][-1],['2026-12-31',.42])
        self.assertEqual(obj['series_source']['DGS2'],'U.S. Treasury')
    def test_policy(self):
        doc={'results':[{'title':'Fixture rule (not real)','publication_date':'2026-12-31','type':'Rule','agencies':[{'name':'Example'}],'html_url':'https://www.federalregister.gov/documents/example'},{'title':'Rejected','publication_date':'2026-12-31','html_url':'http://example.com'}]}
        self.assertEqual(len(policy.parse(doc)),1)
        with TemporaryDirectory() as directory:
            path=Path(directory)/'policy-feed.json'
            original='{"updated_utc":"2026-12-30T00:00:00Z","items":[{"title":"Prior fixture"}]}'
            path.write_text(original)
            with patch.object(policy,'OUT',path),patch.object(policy.urllib.request,'urlopen',side_effect=OSError('fixture failure')):
                self.assertEqual(policy.main(),1)
            self.assertEqual(path.read_text(),original)
    def test_world(self):
        self.assertEqual(news.classify('Fixture headline','BBC World'),'World')
        self.assertIsNone(news.allowed_url('https://bbc.com.attacker.example/','bbc.com'.split()))
    def test_series(self):
        today=dt.date(2026,12,31)
        data='DATE,DGS2\n'+ '\n'.join(f'2026-12-{i:02d},{3+i/100}' for i in range(1,10))
        self.assertEqual(len(econ.history(data,'DGS2',today)),9)
if __name__=='__main__':unittest.main()
