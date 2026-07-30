import { generateSafeUniqueID, generateSlug } from "../utils/job.utils.js";
import { formatVideo } from "../utils/video.utils.js";

export default function jobService(app) {
  const formatJob = async (job) => {
    const jobId = job?.id;

    const [theme, company, [job_tags], [job_questions]] = await Promise.all([
      job?.theme_id
        ? app.themeService.getTheme(job?.company_id, job?.theme_id)
        : Promise.resolve(null),

      app.mysql
        .query(
          `SELECT id, first_name, last_name, organization_name, email FROM companies WHERE id = ? LIMIT 1`,
          [job?.company_id],
        )
        .then(([rows]) => rows[0] || null),

      app.mysql.query(`SELECT * FROM job_tags WHERE job_id = ?`, [jobId]),
      app.mysql.query(`SELECT * FROM job_questions WHERE job_id = ?`, [jobId]),
    ]);
    const videoIdsSet = new Set();

    job_questions.forEach((q) => {
      if (q.video_library_id) videoIdsSet.add(q.video_library_id);
    });

    if (job.intro_video_library_id) {
      videoIdsSet.add(job.intro_video_library_id);
    }

    const videoIds = [...videoIdsSet];

    let videoMap = new Map();

    if (videoIds.length) {
      const [videos] = await app.mysql.query(
        `SELECT * FROM videos WHERE id IN (?)`,
        [videoIds],
      );

      videoMap = new Map(videos.map((v) => [v.id, formatVideo(v)]));
    }

    const formattedQuestions = job_questions.map((q) => ({
      ...q,
      video: q.video_library_id
        ? videoMap.get(q.video_library_id) || null
        : null,
    }));

    const data = {
      ...job,
      job_tags,
      job_questions: formattedQuestions,
      intro_video: job.intro_video_library_id
        ? videoMap.get(job.intro_video_library_id) || null
        : null,
      theme,
      company,
    };

    return data;
  };
  const service = {
    createJob: async (companyId, data) => {
      const {
        title,
        employment_type,
        work_mode,
        experience_min,
        experience_max,
        location,
        openings,
      } = data;
      const [existing] = await app.mysql.query(
        `SELECT id FROM jobs WHERE company_id = ? AND title = ? AND deleted_at IS NULL`,
        [companyId, title],
      );

      if (existing.length > 0) {
        const error = new Error("Job with this title already exists");
        error.statusCode = 400;
        throw error;
      }

      const uniqueID = await generateSafeUniqueID(
        app.mysql,
        "jobs",
        "uniqueID",
      );
      const slug = generateSlug(title);

      // const [result] = await app.mysql.query(
      //   `INSERT INTO jobs (uniqueID, slug, company_id, title, is_active, employment_type, work_mode, experience_min, experience_max, location, openings)
      //    VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      //   [
      //     uniqueID,
      //     slug,
      //     companyId,
      //     title,
      //     employment_type,
      //     work_mode,
      //     experience_min,
      //     experience_max,
      //     location,
      //     openings,
      //   ],
      // );

      const [result] = await app.mysql.query(
        `INSERT INTO jobs (uniqueID, slug, company_id, title, is_active)
         VALUES (?, ?, ?, ?, 0)`,
        [uniqueID, slug, companyId, title],
      );

      const [rows] = await app.mysql.query("SELECT * FROM jobs WHERE id = ?", [
        result.insertId,
      ]);

      return rows[0];
    },
    getJobById: async (companyId, { id, uniqueID }) => {
      if (!id && !uniqueID) {
        const error = new Error("Id or uniqueId is required");
        error.statusCode = 400;
        throw error;
      }

      let query = `
        SELECT * FROM jobs 
        WHERE company_id = ? 
        AND deleted_at IS NULL
      `;
      const params = [companyId];

      if (id) {
        query += ` AND id = ?`;
        params.push(id);
      } else if (uniqueID) {
        query += ` AND uniqueID = ?`;
        params.push(uniqueID);
      }

      const [rows] = await app.mysql.query(query, params);

      if (!rows[0]) {
        const error = new Error("Job not found");
        error.statusCode = 404;
        throw error;
      }
      return formatJob(rows[0]);
    },
    getJobs: async (companyId, filters = {}) => {
      const {
        status,
        search,
        // 🔮 future filters — just uncomment when needed
        // theme_id,
        // date_from,
        // date_to,
        // limit = 10,
        // page = 1,
      } = filters;
      let query = `SELECT * FROM jobs WHERE company_id = ? AND deleted_at IS NULL`;
      const params = [companyId];
      if (status !== undefined) {
        if (status === "active" || status === 1 || status === "1") {
          query += ` AND is_active = 1`;
        } else if (status === "inactive" || status === 0 || status === "0") {
          query += ` AND is_active = 0`;
        }
      }

      if (search) {
        query += ` AND title LIKE ?`;
        params.push(`%${search}%`);
      }

      // 🔮 future filters
      // if (theme_id) { query += ` AND theme_id = ?`; params.push(theme_id); }
      // if (date_from) { query += ` AND created_at >= ?`; params.push(date_from); }
      // if (date_to)   { query += ` AND created_at <= ?`; params.push(date_to); }

      query += ` ORDER BY created_at DESC`;

      const [[jobs], [activeCount], [inactiveCount]] = await Promise.all([
        app.mysql.query(query, params),
        app.mysql.query(
          `SELECT COUNT(*) as count FROM jobs WHERE company_id = ? AND is_active = 1 AND deleted_at IS NULL`,
          [companyId],
        ),
        app.mysql.query(
          `SELECT COUNT(*) as count FROM jobs WHERE company_id = ? AND is_active = 0 AND deleted_at IS NULL`,
          [companyId],
        ),
      ]);

      if (jobs.length === 0) {
        return {
          jobs: [],
          activeJobsCount: activeCount[0].count,
          inactiveJobsCount: inactiveCount[0].count,
        };
      }

      const jobIds = jobs.map((j) => j.id);

      const [tagsRes, questionsRes, videosRes, invitationsRes] =
        await Promise.all([
          app.mysql.query(`SELECT * FROM job_tags WHERE job_id IN (?)`, [
            jobIds,
          ]),
          app.mysql.query(`SELECT * FROM job_questions WHERE job_id IN (?)`, [
            jobIds,
          ]),
          app.mysql.query(
            `SELECT * FROM videos WHERE id IN (
        SELECT DISTINCT video_library_id 
        FROM job_questions 
        WHERE job_id IN (?)
      )`,
            [jobIds],
          ),
          app.mysql.query(
            `SELECT job_id, status, COUNT(*) as count
       FROM invitations
       WHERE job_id IN (?)
       GROUP BY job_id, status`,
            [jobIds],
          ),
        ]);

      const [allTags] = tagsRes;
      const [allQuestions] = questionsRes;
      const [allVideos] = videosRes;
      const [allInvitations] = invitationsRes;

      // 🧠 create maps (O(1) lookup)
      const tagMap = {};
      allTags.forEach((tag) => {
        if (!tagMap[tag.job_id]) tagMap[tag.job_id] = [];
        tagMap[tag.job_id].push(tag);
      });

      const questionMap = {};
      allQuestions.forEach((q) => {
        if (!questionMap[q.job_id]) questionMap[q.job_id] = [];
        questionMap[q.job_id].push(q);
      });

      const videoMap = {};
      allVideos.forEach((v) => {
        videoMap[v.id] = {
          id: v.id,
          display_name: v.display_name,
          cloudinary_video_url: v.cloudinary_video_url,
          cloudinary_thumbnail_url: v.cloudinary_thumbnail_url,
        };
      });

      const statusLabelMap = {
        1: "invited_count",
        2: "to_evaluate_count",
        3: "shortlisted_count",
        4: "discarded_count",
      };

      const invitationMap = {};
      allInvitations.forEach(({ job_id, status, count }) => {
        if (!invitationMap[job_id]) {
          invitationMap[job_id] = {
            invited_count: 0,
            to_evaluate_count: 0,
            shortlisted_count: 0,
            discarded_count: 0,
          };
        }
        const key = statusLabelMap[status];
        if (key) invitationMap[job_id][key] = Number(count);
      });

      const defaultCounts = {
        invited_count: 0,
        to_evaluate_count: 0,
        shortlisted_count: 0,
        discarded_count: 0,
      };

      // 🔥 final mapping (NO DB calls here)
      const formattedJobs = jobs.map((job) => ({
        job: {
          ...job,
          job_tags: tagMap[job.id] || [],
          job_questions: (questionMap[job.id] || []).map((q) => ({
            ...q,
            video: q.video_library_id
              ? videoMap[q.video_library_id] || null
              : null,
          })),
        },
        ...(invitationMap[job.id] || defaultCounts),
      }));

      return {
        jobs: formattedJobs,
        activeJobsCount: activeCount[0].count,
        inactiveJobsCount: inactiveCount[0].count,
      };
    },
    updateJob: async (companyId, id, data) => {
      return app.withTransaction(async (conn) => {
        try {
          const jobTableAllowedFields = [
            "title",
            "intro_video_library_id",
            "candidate_thinking_time",
            "candidate_max_ans_time",
            "theme_id",
            "question_retakes",
            "is_active",
            "employment_type",
            "work_mode",
            "experience_min",
            "experience_max",
            "location",
            "openings",
          ];
          const jobFields = [];
          const jobValues = [];
          for (const field of jobTableAllowedFields) {
            if (field === "is_active") {
              jobFields.push(`${field} = ?`);
              jobValues.push("1");
            } else if (data[field] !== undefined) {
              let value = data[field];
              if (field === "theme_id") {
                value = value ? Number(value) : null;
              }
              jobFields.push(`${field} = ?`);
              jobValues.push(value);
            }
          }

          if (jobFields.length > 0) {
            jobValues.push(id, companyId);
            await conn.query(
              `UPDATE jobs SET ${jobFields.join(", ")} WHERE id = ? AND company_id = ?`,
              jobValues,
            );
          }

          if (data?.tags !== undefined) {
            await service.upsertTags(id, data.tags, conn);
          }

          if (data?.questions !== undefined) {
            await service.upsertQuestions(id, data.questions, conn);
          }

          const job = await service.getJobById(companyId, { id });

          return await formatJob(job);
          return await job;
        } catch (err) {
          throw err;
        }
      });
    },
    updateJobStatus: async (companyId, uniqueID) => {
      const job = await service.getJobById(companyId, { uniqueID });
      if (!job.is_active) {
        const [[question]] = await app.mysql.query(
          `SELECT COUNT(*) as total
       FROM job_questions
       WHERE job_id = ?`,
          [job.id],
        );

        if (question.total === 0) {
          const error = new Error(
            "Job must have at least one question before activating",
          );
          error.statusCode = 400;
          throw error;
        }
      }
      await app.mysql.query(
        `UPDATE jobs 
     SET is_active = NOT is_active 
     WHERE uniqueID = ? AND company_id = ?`,
        [uniqueID, companyId],
      );
      return await formatJob(await service.getJobById(companyId, { uniqueID }));
    },
    deleteJob: async (companyId, uniqueID) => {
      const [existing] = await app.mysql.query(
        `SELECT id FROM jobs WHERE uniqueID = ? AND company_id = ? AND deleted_at IS NULL`,
        [uniqueID, companyId],
      );

      if (existing.length === 0) {
        const error = new Error("Job not found");
        error.statusCode = 404;
        throw error;
      }

      await app.mysql.query(
        `UPDATE jobs SET deleted_at = NOW() WHERE uniqueID = ? AND company_id = ?`,
        [uniqueID, companyId],
      );

      return true;
    },
    upsertTags: async (jobId, tags = [], conn) => {
      if (!Array.isArray(tags)) return;
      const incomingIds = [];

      for (const tag of tags) {
        if (tag?.id) {
          incomingIds.push(tag.id);
          await conn.query(
            `UPDATE job_tags SET tag = ? WHERE id = ? AND job_id = ?`,
            [tag?.tag, tag?.id, jobId],
          );
        } else {
          const [res] = await conn.query(
            `INSERT INTO job_tags (job_id, tag) VALUES (?, ?)`,
            [jobId, tag?.tag],
          );
          incomingIds.push(res.insertId);
        }
      }

      // 🧹 delete removed tags
      if (incomingIds.length) {
        await conn.query(
          `DELETE FROM job_tags WHERE job_id = ? AND id NOT IN (${incomingIds.map(() => "?").join(",")})`,
          [jobId, ...incomingIds],
        );
      } else {
        // if empty array → delete all
        await conn.query(`DELETE FROM job_tags WHERE job_id = ?`, [jobId]);
      }
    },
    upsertQuestions: async (jobId, questions = [], conn) => {
      if (!Array.isArray(questions)) return;
      const incomingIds = [];
      for (const q of questions) {
        if (q?.id) {
          incomingIds.push(q.id);
          await conn.query(
            `UPDATE job_questions 
         SET video_library_id = ?, question = ?, question_explanation = ?, sort = ?
         WHERE id = ? AND job_id = ?`,
            [
              q.video_library_id,
              q.question,
              q.question_explanation,
              q.sort,
              q.id,
              jobId,
            ],
          );
        } else {
          const [res] = await conn.query(
            `INSERT INTO job_questions 
         (job_id, video_library_id, question, question_explanation, sort)
         VALUES (?, ?, ?, ?, ?)`,
            [
              jobId,
              q.video_library_id,
              q.question,
              q.question_explanation,
              q.sort,
            ],
          );
          incomingIds.push(res.insertId);
        }
      }

      if (incomingIds.length > 0) {
        await conn.query(
          `DELETE FROM job_questions WHERE job_id = ? AND id NOT IN (${incomingIds.map(() => "?").join(",")})`,
          [jobId, ...incomingIds],
        );
      } else {
        await conn.query(`DELETE FROM job_questions WHERE job_id = ?`, [jobId]);
      }
    },
    deleteTagById: async (companyId, tagId) => {
      const [existing] = await app.mysql.query(
        `SELECT id FROM job_tags WHERE id = ?`,
        [tagId],
      );

      if (existing.length === 0) {
        const error = new Error("Tag not found");
        error.statusCode = 404;
        throw error;
      }

      await app.mysql.query(`DELETE FROM job_tags WHERE id = ?`, [tagId]);

      return true;
    },
    deleteQuestionById: async (companyId, questionId) => {
      const [existing] = await app.mysql.query(
        `SELECT id FROM job_questions WHERE id = ?`,
        [questionId],
      );

      if (existing.length === 0) {
        const error = new Error("Question not found");
        error.statusCode = 404;
        throw error;
      }

      await app.mysql.query(`DELETE FROM job_questions WHERE id = ?`, [
        questionId,
      ]);

      return true;
    },
    getJobQuestions: async (companyId, uniqueID) => {
      const [rows] = await app.mysql.query(
        `SELECT jq.* 
          FROM job_questions jq
          JOIN jobs j ON jq.job_id = j.id
          WHERE j.uniqueID = ?`,
        [uniqueID],
      );
      return rows;
    },
  };
  return service;
}
