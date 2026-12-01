"""Pruebas HTTP de la API Python, sin credenciales ni servicios externos."""
import json
import threading
import unittest
import urllib.request
import urllib.error
from functools import partial
from http.server import ThreadingHTTPServer
from catalogo import Handler, PUBLIC

class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(PUBLIC)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.url = f'http://127.0.0.1:{cls.server.server_port}'

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def get(self, path):
        with urllib.request.urlopen(self.url + path) as response:
            return json.load(response)

    def test_all_and_filters(self):
        self.assertEqual(self.get('/api/catalogo')['count'], 3)
        self.assertEqual(self.get('/api/catalogo?max_cloud_cover=20')['count'], 2)
        self.assertEqual(self.get('/api/catalogo?date_from=2021-09-01&date_to=2021-10-01')['count'], 1)
        self.assertEqual(self.get('/api/catalogo?date_from=2022-01-01')['count'], 0)

    def test_bad_filters_and_reservoir(self):
        for path, code in [('?date_from=2021-02-30',400),('?max_cloud_cover=NaN',400),('?date_from=2022-01-01&date_to=2021-01-01',400),('?reservoir_id=other',404)]:
            with self.assertRaises(urllib.error.HTTPError) as result:
                self.get('/api/catalogo'+path)
            self.assertEqual(result.exception.code, code)

    def test_manifests_are_accessible(self):
        for scene in self.get('/api/catalogo')['scenes']:
            self.assertEqual(self.get(scene['manifest_url'])['image']['scene_id'],scene['scene_id'])

if __name__ == '__main__':
    unittest.main()
