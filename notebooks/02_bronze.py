# Notebook 02 - BRONZE layer
#
# What this notebook does:
#   Reads the raw JSON files from Files/raw and saves them as Delta tables.
#   Each file = one row, and the whole file content goes into the raw_json column.
#
#   bronze_scoreboard      <- Files/raw/scoreboard/*.json      (daily schedules)
#   bronze_match_details   <- Files/raw/match_details/*.json   (match details)
#
# In the Bronze layer we do not change or clean anything - it is a faithful copy of the source.
# Parsing the JSON into columns happens in dbt (Silver layer).
# Before running: attach the Lakehouse as the default.

# Cell 1: Daily schedules
from pyspark.sql import functions as F

scoreboards = (
    spark.read.text("Files/raw/scoreboard/*.json", wholetext=True)   # whole file as a single text value
    .select(
        F.col("_metadata.file_name").alias("file_name"),               # e.g. 2026-11-25.json
        F.col("value").alias("raw_json"),
        F.current_timestamp().alias("loaded_at"),
    )
)

scoreboards.write.mode("overwrite").format("delta").saveAsTable("bronze_scoreboard")
print("bronze_scoreboard:", spark.table("bronze_scoreboard").count(), "rows")


# Cell 2: Match details
match_details = (
    spark.read.text("Files/raw/match_details/*.json", wholetext=True)
    .select(
        F.regexp_replace(F.col("_metadata.file_name"), r"\.json$", "").alias("match_id"),  # file name = match id
        F.col("value").alias("raw_json"),
        F.current_timestamp().alias("loaded_at"),
    )
)

match_details.write.mode("overwrite").format("delta").saveAsTable("bronze_match_details")
print("bronze_match_details:", spark.table("bronze_match_details").count(), "rows")


# Cell 3: Preview
display(spark.sql("SELECT file_name, length(raw_json) AS characters, loaded_at FROM bronze_scoreboard ORDER BY file_name DESC LIMIT 5"))
