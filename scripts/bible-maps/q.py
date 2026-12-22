import duckdb,os,re,urllib.request
def con():
    c=duckdb.connect()
    import duckdb_extensions; duckdb_extensions.import_extension("httpfs",con=c); c.execute("LOAD httpfs")
    c.execute(f"SET http_proxy='{os.environ['HTTPS_PROXY'].replace('http://','')}'"); c.execute("SET ca_cert_file='/root/.ccr/ca-bundle.crt'"); c.execute("SET threads=16")
    return c
H="https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
def files(theme,typ):
    x=urllib.request.urlopen(H+f"?list-type=2&prefix=release/2026-12-16.0/theme={theme}/type={typ}/").read().decode()
    return [H+k.replace('=','%3D') for k in re.findall(r'<Key>([^<]+)</Key>',x)]
