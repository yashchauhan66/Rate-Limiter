const endpointType=(type)=>{
    return (req,res,next)=>{
        req.endpointType= type;
        next()
    }
}
export default endpointType;