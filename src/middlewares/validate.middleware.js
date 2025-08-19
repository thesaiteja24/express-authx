import { ApiError } from '../utils/apiError.js'

export const validate = schema  => {
  return (req, res, next) => {

    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    })

    if (!result.success) {
      const errors = result.error.issues.map(issue => {
        const field = issue.path.slice(-1)[0] || 'field'
        return `${field}: ${issue.message}`
      })
      return next(new ApiError(400, 'Validation failed', errors))
    }

    // Overwrite req with parsed/validated data
    req.body = result.data.body

    next()
  }
}
