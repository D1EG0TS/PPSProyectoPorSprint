import pymysql
connection = pymysql.connect(host='localhost', user='root', password='', database='diegoexproof')
try:
    with connection.cursor() as cursor:
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print("Tables in diegoexproof:")
        for table in tables:
            print(f"- {table[0]}")
finally:
    connection.close()
