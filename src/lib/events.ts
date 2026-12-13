export type EventItem = {
 id: string; title: string; description: string; date: string; end_date: string; time: string;
 location: string; price: string; link: string; status: 'Published' | 'Draft';
};
export const emptyEvent: EventItem = {id:'',title:'',description:'',date:'',end_date:'',time:'',location:'',price:'',link:'',status:'Draft'};
