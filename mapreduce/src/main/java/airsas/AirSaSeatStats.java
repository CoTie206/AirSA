package airsas;

import java.io.IOException;

import org.apache.hadoop.conf.Configured;
import org.apache.hadoop.fs.Path;
import org.apache.hadoop.io.LongWritable;
import org.apache.hadoop.io.Text;
import org.apache.hadoop.mapreduce.Job;
import org.apache.hadoop.mapreduce.Mapper;
import org.apache.hadoop.mapreduce.Reducer;
import org.apache.hadoop.mapreduce.lib.input.FileInputFormat;
import org.apache.hadoop.mapreduce.lib.output.FileOutputFormat;
import org.apache.hadoop.util.Tool;
import org.apache.hadoop.util.ToolRunner;

/** Counts AirSA TSV records by status, airline, cabin, route, and month. */
public final class AirSaSeatStats extends Configured implements Tool {
    private static final int COLUMN_COUNT = 7;

    enum InputRows {
        VALID,
        COMMENT,
        HEADER,
        INVALID
    }

    public static final class SeatMapper extends Mapper<LongWritable, Text, Text, LongWritable> {
        private static final LongWritable ONE = new LongWritable(1L);
        private final Text outputKey = new Text();

        @Override
        protected void map(LongWritable offset, Text line, Context context)
                throws IOException, InterruptedException {
            String raw = line.toString();
            if (!raw.isEmpty() && raw.charAt(0) == '\uFEFF') {
                raw = raw.substring(1);
            }
            String trimmed = raw.trim();
            if (trimmed.isEmpty()) {
                return;
            }
            if (trimmed.startsWith("#")) {
                context.getCounter(InputRows.COMMENT).increment(1L);
                return;
            }

            String[] columns = raw.split("\\t", -1);
            if (columns.length > 0 && "chuyen_bay".equalsIgnoreCase(columns[0].trim())) {
                context.getCounter(InputRows.HEADER).increment(1L);
                return;
            }
            if (columns.length != COLUMN_COUNT) {
                context.getCounter(InputRows.INVALID).increment(1L);
                return;
            }

            for (int i = 0; i < columns.length; i++) {
                columns[i] = columns[i].trim();
            }
            int month;
            try {
                month = Integer.parseInt(columns[6]);
            } catch (NumberFormatException exception) {
                context.getCounter(InputRows.INVALID).increment(1L);
                return;
            }
            if (month < 1 || month > 12 || hasEmptyRequiredValue(columns)) {
                context.getCounter(InputRows.INVALID).increment(1L);
                return;
            }

            context.getCounter(InputRows.VALID).increment(1L);
            emit(context, "trang_thai", columns[4]);
            emit(context, "hang_bay", columns[1]);
            emit(context, "hang_ghe", columns[5]);
            emit(context, "tuyen_bay", columns[2] + " -> " + columns[3]);
            emit(context, "thang", columns[6]);
        }

        private static boolean hasEmptyRequiredValue(String[] columns) {
            for (String column : columns) {
                if (column.isEmpty()) {
                    return true;
                }
            }
            return false;
        }

        private void emit(Context context, String dimension, String value)
                throws IOException, InterruptedException {
            // The key contains two TSV fields; TextOutputFormat adds the third field (count).
            outputKey.set(dimension + "\t" + value);
            context.write(outputKey, ONE);
        }
    }

    public static final class SumReducer extends Reducer<Text, LongWritable, Text, LongWritable> {
        private final LongWritable total = new LongWritable();

        @Override
        protected void reduce(Text key, Iterable<LongWritable> values, Context context)
                throws IOException, InterruptedException {
            long sum = 0L;
            for (LongWritable value : values) {
                sum += value.get();
            }
            total.set(sum);
            context.write(key, total);
        }
    }

    private static int runJob(String[] args, org.apache.hadoop.conf.Configuration configuration)
            throws IOException, ClassNotFoundException, InterruptedException {
        Job job = Job.getInstance(configuration, "AirSA seat status aggregation");
        job.setJarByClass(AirSaSeatStats.class);
        job.setMapperClass(SeatMapper.class);
        job.setCombinerClass(SumReducer.class);
        job.setReducerClass(SumReducer.class);
        job.setMapOutputKeyClass(Text.class);
        job.setMapOutputValueClass(LongWritable.class);
        job.setOutputKeyClass(Text.class);
        job.setOutputValueClass(LongWritable.class);
        FileInputFormat.addInputPath(job, new Path(args[0]));
        FileOutputFormat.setOutputPath(job, new Path(args[1]));
        return job.waitForCompletion(true) ? 0 : 1;
    }

    @Override
    public int run(String[] args) throws Exception {
        if (args.length != 2) {
            System.err.println("Usage: AirSaSeatStats <input-path> <output-path>");
            return 2;
        }
        return runJob(args, getConf());
    }

    public static void main(String[] args) throws Exception {
        System.exit(ToolRunner.run(new AirSaSeatStats(), args));
    }
}
