export type Service = {
 id: string; name: string; description: string; details: string; price: string;
 status: 'Published' | 'Draft';
};
export const emptyService: Service = {id:'',name:'',description:'',details:'',price:'',status:'Draft'};
