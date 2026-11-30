"""Print a base64 SQLite database containing only fictional validation data."""
import base64
import sqlite3

connection = sqlite3.connect(":memory:")
connection.execute("CREATE TABLE missions(id INTEGER PRIMARY KEY, title TEXT, state TEXT)")
connection.executemany("INSERT INTO missions VALUES (?, ?, ?)", [
    (1, "Fictional UI task", "working"),
    (2, "Fictional artifact task", "done"),
])
connection.commit()
print(base64.b64encode(connection.serialize()).decode())
