export default function videoController(app) {
  return {
    uploadVideo: async (req, reply) => {
      const companyId = req.user.id;
      const parts = req.parts();
      let fileBuffer = null;
      let fileName = null;
      const fields = {};

      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }
      const video = await app.videoService.uploadVideo({
        companyId,
        fileBuffer,
        fileName,
        displayName: fields.display_name,
      });
      return reply.send({
        data: video,
        message: "video uploaded successfully!",
      });
    },
    getVideos: async (req, reply) => {
      const companyId = req.user.id;
      const { page, limit } = req.query;

      const pageNo = Math.max(1, parseInt(page) || 1);
      const limitNo = Math.min(100, parseInt(limit) || 10);
      const offset = (pageNo - 1) * limitNo;

      const { videos, total } = await app.videoService.getVideos(companyId, {
        limit: limitNo,
        offset,
      });

      const pagination = {
        total,
        page: pageNo,
        limit: limitNo,
        pages: Math.ceil(total / limitNo),
        hasNext: pageNo < Math.ceil(total / limitNo),
        hasPrev: pageNo > 1,
      };
      return reply.send({
        data: { videos, pagination },
      });
    },
    getVideoById: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const video = await app.videoService.getVideoById(companyId, id);
      return reply.send({
        data: video,
      });
    },
    deleteVideo: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      await app.videoService.deleteVideo(companyId, id);
      return reply.send({
        message: "Video deleted successfully!",
      });
    },
    updateVideo: async (req, reply) => {
      const companyId = req.user.id;
      const id = Number(req.params.id);
      const parts = req.parts();
      let fileBuffer = null;
      let fileName = null;
      const fields = {};

      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      const video = await app.videoService.updateVideo(companyId, id, {
        displayName: fields.display_name,
        fileBuffer,
        fileName,
      });
      return reply.send({
        data: video,
        message: "video updated successfully!",
      });
    },
  };
}
